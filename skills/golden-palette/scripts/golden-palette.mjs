#!/usr/bin/env node
// golden-palette — derives a full palette from one primary color with the golden ratio.
// No dependency. Usage: node golden-palette.mjs "#2563EB" [--format md|css|tailwind|json]
//
// Rules (all derived from φ = (1+√5)/2):
//   - hues: golden angle 360/φ² ≈ 137.5° added twice (secondary, accent)
//   - chroma: secondary = primary × φ⁻¹; tinted neutrals = primary × φ⁻³ (capped)
//   - neutral scale: 7 lightness steps whose gaps grow by a factor φ
//   - states: hover = φ⁻⁶, active = φ⁻⁵ of lightness
//   - screen split: 61.8 % neutral · 23.6 % primary/secondary · 14.6 % accent
// The hue of the primary is never changed; only lightness moves to reach contrast.

export const PHI = (1 + Math.sqrt(5)) / 2;
export const GOLDEN_ANGLE = 360 / (PHI * PHI);
const INV = (n) => Math.pow(PHI, -n);

// ---------- OKLCH <-> sRGB conversions ----------
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const fromLin = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

export function hexToRgb(hex) {
  let h = String(hex).trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error(`Invalid color: "${hex}". Expected #RRGGBB.`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}

export function rgbToHex([r, g, b]) {
  return '#' + [r, g, b].map((v) => Math.round(clamp01(v) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function rgbToOklch(rgb) {
  const [r, g, b] = rgb.map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(a, bb);
  let h = (Math.atan2(bb, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { L, C, h: C < 1e-4 ? 0 : h };
}

function oklchToLinear({ L, C, h }) {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const inGamut = (lin) => lin.every((v) => v >= -1e-6 && v <= 1 + 1e-6);

// Reduces chroma (hue and lightness kept) until the color fits the sRGB gamut.
export function gamutMap(color) {
  let { L, C, h } = color;
  L = clamp01(L);
  if (inGamut(oklchToLinear({ L, C, h }))) return { L, C, h };
  let lo = 0;
  let hi = C;
  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(oklchToLinear({ L, C: mid, h }))) lo = mid;
    else hi = mid;
  }
  return { L, C: lo, h };
}

export function oklchToHex(color) {
  const mapped = gamutMap(color);
  return rgbToHex(oklchToLinear(mapped).map((v) => fromLin(clamp01(v))));
}

const hueNorm = (h) => ((h % 360) + 360) % 360;

// ---------- WCAG contrast ----------
export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(hexA, hexB) {
  const a = luminance(hexA);
  const b = luminance(hexB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

// ---------- palette construction ----------
const L_MAX = 0.985;
const L_MIN = 0.145;
const NEUTRAL_NAMES = ['bg', 'surface', 'surface-2', 'border', 'border-strong', 'text-muted', 'text'];

// Seven steps whose successive gaps grow by a factor φ.
// Light: start at the top (bg) and go down. Dark: start at the bottom (bg) and go up.
export function neutralLightness(dark) {
  const gaps = Array.from({ length: 6 }, (_, i) => Math.pow(PHI, i));
  const unit = (L_MAX - L_MIN) / gaps.reduce((s, g) => s + g, 0);
  const out = [dark ? L_MIN : L_MAX];
  for (const g of gaps) out.push(out[out.length - 1] + (dark ? 1 : -1) * g * unit);
  return out;
}

function fit(base, { against, min, fixedOnTop = null, dark, onCandidates }) {
  // Moves lightness (never hue) until the limits hold.
  const step = dark ? 0.005 : -0.005;
  let L = base.L;
  for (let i = 0; i < 400; i++) {
    const color = { ...base, L };
    const hex = oklchToHex(color);
    if (contrast(hex, against) >= min) {
      const on = onCandidates
        .map((c) => ({ hex: c, ratio: contrast(hex, c) }))
        .sort((a, b) => b.ratio - a.ratio)[0];
      if (on.ratio >= 4.5) return { color, hex, on: on.hex, adjusted: Math.abs(L - base.L) > 1e-9 };
    }
    L += step;
    if (L < 0.05 || L > 0.98) break;
  }
  const hex = oklchToHex({ ...base, L: clamp01(L) });
  const on = onCandidates.map((c) => ({ hex: c, ratio: contrast(hex, c) })).sort((a, b) => b.ratio - a.ratio)[0];
  return { color: { ...base, L: clamp01(L) }, hex, on: on.hex, adjusted: true, failed: true };
}

export function buildMode(primary, dark) {
  const tintC = Math.min(0.02, primary.C * INV(3));
  const ls = neutralLightness(dark);
  const tokens = {};
  NEUTRAL_NAMES.forEach((name, i) => {
    const c = { L: ls[i], C: tintC, h: primary.h };
    tokens[name] = { oklch: c, hex: oklchToHex(c) };
  });
  const bg = tokens.bg.hex;
  const ink = tokens.text.hex;
  const on = ['#FFFFFF', dark ? bg : ink]; // text on a brand color: white or the darkest color of the mode

  // text-muted must reach 4.5:1 on the background
  const mutedFit = fit(tokens['text-muted'].oklch, { against: bg, min: 4.5, dark, onCandidates: [bg] });
  tokens['text-muted'] = { oklch: mutedFit.color, hex: mutedFit.hex };

  const brand = {
    primary: { base: { ...primary, C: primary.C }, min: 4.5 },
    secondary: { base: { L: primary.L, C: primary.C * INV(1), h: hueNorm(primary.h + GOLDEN_ANGLE) }, min: 3 },
    accent: { base: { L: primary.L, C: primary.C, h: hueNorm(primary.h + 2 * GOLDEN_ANGLE) }, min: 3 },
  };
  const report = { adjusted: [], failed: [] };
  const names = ['primary', 'secondary', 'accent'];
  for (const name of names) {
    const r = fit(brand[name].base, { against: bg, min: brand[name].min, dark, onCandidates: on });
    tokens[name] = { oklch: r.color, hex: r.hex, on: r.on };
    if (r.adjusted) report.adjusted.push(name);
    if (r.failed) report.failed.push(name);
  }
  const shift = (c, k) => ({ ...c, L: clamp01(c.L + (dark ? 1 : -1) * INV(k)) });
  const hov = shift(tokens.primary.oklch, 6);
  const act = shift(tokens.primary.oklch, 5);
  tokens['primary-hover'] = { oklch: hov, hex: oklchToHex(hov) };
  tokens['primary-active'] = { oklch: act, hex: oklchToHex(act) };

  const statusC = Math.min(0.19, Math.max(0.12, primary.C));
  const statuses = { success: 145, warning: 85, error: 25 };
  for (const [name, hue] of Object.entries(statuses)) {
    const r = fit({ L: dark ? 0.72 : 0.55, C: statusC, h: hue }, { against: bg, min: 4.5, dark, onCandidates: on });
    tokens[name] = { oklch: r.color, hex: r.hex, on: r.on };
    if (r.failed) report.failed.push(name);
  }
  return { tokens, report };
}

export function buildPalette(primaryHex) {
  const primary = rgbToOklch(hexToRgb(primaryHex));
  const warnings = [];
  if (primary.C < 0.03) warnings.push('Near-neutral primary (chroma < 0.03): the palette hue is arbitrary.');
  const light = buildMode(primary, false);
  const dark = buildMode(primary, true);
  const given = oklchToHex(gamutMap(primary));
  const changed = light.report.adjusted.includes('primary') || dark.report.adjusted.includes('primary');
  const toHex = (m) => m.tokens.primary.hex;
  return {
    input: primaryHex.toUpperCase(),
    phi: PHI,
    goldenAngle: GOLDEN_ANGLE,
    source: { L: primary.L, C: primary.C, h: primary.h, hex: given },
    light: light.tokens,
    dark: dark.tokens,
    adjusted: { light: light.report.adjusted, dark: dark.report.adjusted },
    failed: { light: light.report.failed, dark: dark.report.failed },
    primaryByMode: { light: toHex(light), dark: toHex(dark), changedFromInput: changed },
    distribution: { neutral: INV(1), primarySecondary: INV(3), accent: INV(4) },
    warnings,
  };
}

// ---------- contrast report ----------
export function contrastRows(palette) {
  const rows = [];
  for (const mode of ['light', 'dark']) {
    const t = palette[mode];
    const pairs = [
      ['text', 'bg', t.text, t.bg, 4.5],
      ['text', 'surface', t.text, t.surface, 4.5],
      ['text-muted', 'bg', t['text-muted'], t.bg, 4.5],
      ['primary', 'bg', t.primary, t.bg, 4.5],
      ['on-primary', 'primary', { hex: t.primary.on }, t.primary, 4.5],
      ['secondary', 'bg', t.secondary, t.bg, 3],
      ['on-secondary', 'secondary', { hex: t.secondary.on }, t.secondary, 4.5],
      ['accent', 'bg', t.accent, t.bg, 3],
      ['on-accent', 'accent', { hex: t.accent.on }, t.accent, 4.5],
      ['success', 'bg', t.success, t.bg, 4.5],
      ['warning', 'bg', t.warning, t.bg, 4.5],
      ['error', 'bg', t.error, t.bg, 4.5],
    ];
    for (const [fg, bgName, a, b, min] of pairs) {
      const ratio = contrast(a.hex, b.hex);
      rows.push({ mode, fg, bg: bgName, ratio: Math.round(ratio * 100) / 100, min, pass: ratio >= min });
    }
  }
  return rows;
}

// ---------- output formats ----------
const f3 = (n) => (Math.round(n * 1000) / 1000).toString();
const oklchStr = (c) => `oklch(${f3(c.L * 100)}% ${f3(c.C)} ${f3(c.h)})`;
const ORDER = ['bg', 'surface', 'surface-2', 'border', 'border-strong', 'text-muted', 'text', 'primary', 'primary-hover', 'primary-active', 'secondary', 'accent', 'success', 'warning', 'error'];

export function toCss(p) {
  const block = (sel, t) =>
    `${sel} {\n` +
    ORDER.map((k) => `  --color-${k}: ${t[k].hex}; /* ${oklchStr(t[k].oklch)} */`).join('\n') +
    '\n' +
    ['primary', 'secondary', 'accent', 'success', 'warning', 'error'].map((k) => `  --color-on-${k}: ${t[k].on};`).join('\n') +
    '\n}';
  return `${block(':root', p.light)}\n\n${block('[data-theme="dark"]', p.dark)}\n\n@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n${ORDER.map((k) => `    --color-${k}: ${p.dark[k].hex};`).join('\n')}\n  }\n}\n`;
}

export function toTailwind(p) {
  const colors = ORDER.map((k) => `      '${k}': 'var(--color-${k})',`).join('\n');
  const on = ['primary', 'secondary', 'accent', 'success', 'warning', 'error'].map((k) => `      'on-${k}': 'var(--color-on-${k})',`).join('\n');
  return `// tailwind.config — values come from the CSS variables (see --format css)\nexport default {\n  theme: {\n    extend: {\n      colors: {\n${colors}\n${on}\n      },\n    },\n  },\n};\n`;
}

export function toMarkdown(p) {
  const pct = (n) => `${(n * 100).toFixed(1)} %`;
  const tokenTable = (mode) =>
    '| Token | Hex | OKLCH |\n| --- | --- | --- |\n' +
    ORDER.map((k) => `| \`${k}\` | \`${p[mode][k].hex}\` | \`${oklchStr(p[mode][k].oklch)}\` |`).join('\n');
  const rows = contrastRows(p);
  const contrastTable =
    '| Mode | Foreground | Background | Ratio | Minimum | |\n| --- | --- | --- | --- | --- | --- |\n' +
    rows.map((r) => `| ${r.mode} | ${r.fg} | ${r.bg} | ${r.ratio} | ${r.min} | ${r.pass ? 'OK' : '**FAIL**'} |`).join('\n');
  const adj = [
    ...p.adjusted.light.map((n) => `${n} (light)`),
    ...p.adjusted.dark.map((n) => `${n} (dark)`),
  ];
  return `## Golden palette — primary ${p.input}

- Source OKLCH: L ${f3(p.source.L)} · C ${f3(p.source.C)} · h ${f3(p.source.h)}°
- Golden angle: ${f3(p.goldenAngle)}° (360 / φ²) — secondary h + ${f3(p.goldenAngle)}°, accent h + ${f3(2 * p.goldenAngle)}°
- Primary kept: light \`${p.primaryByMode.light}\` · dark \`${p.primaryByMode.dark}\`${p.primaryByMode.changedFromInput ? ' (lightness adjusted for contrast, hue kept)' : ''}
- Screen split: neutral ${pct(p.distribution.neutral)} · primary and secondary ${pct(p.distribution.primarySecondary)} · accent ${pct(p.distribution.accent)}
${adj.length ? `- Lightness adjusted for contrast: ${adj.join(', ')}\n` : ''}${p.warnings.map((w) => `- ⚠️ ${w}\n`).join('')}
### Tokens — light

${tokenTable('light')}

### Tokens — dark

${tokenTable('dark')}

### Contrast (WCAG 2.1)

${contrastTable}
`;
}

// ---------- CLI ----------
const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  const args = process.argv.slice(2);
  const fmtIdx = args.indexOf('--format');
  const format = fmtIdx >= 0 ? args[fmtIdx + 1] : 'md';
  const hex = args.find((a, i) => !a.startsWith('--') && (fmtIdx < 0 || i !== fmtIdx + 1));
  if (!hex) {
    console.error('Usage: node golden-palette.mjs "#RRGGBB" [--format md|css|tailwind|json]');
    process.exit(2);
  }
  let palette;
  try {
    palette = buildPalette(hex);
  } catch (e) {
    console.error(e.message);
    process.exit(2);
  }
  const out = { md: toMarkdown, css: toCss, tailwind: toTailwind, json: (p) => JSON.stringify(p, null, 2) + '\n' }[format];
  if (!out) {
    console.error(`Unknown format: ${format}`);
    process.exit(2);
  }
  process.stdout.write(out(palette));
  const failed = [...palette.failed.light, ...palette.failed.dark];
  if (failed.length) {
    console.error(`⚠️ Contrast not reached for: ${failed.join(', ')}`);
    process.exit(1);
  }
}
