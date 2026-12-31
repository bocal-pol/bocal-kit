#!/usr/bin/env node
// golden-layout — page proportions from the golden ratio and the Fibonacci sequence.
// No dependency. Usage:
//   node golden-layout.mjs [--width 1440] [--base 16] [--portrait] [--steps 7] [--format md|css|tailwind|json|svg]
//   node golden-layout.mjs check <a> <b> [--tol 0.03]   (is the ratio a/b equal to φ within the tolerance?)
//
// Rules:
//   - spacing, radius, gutters: terms of the Fibonacci sequence (px)
//   - type scale: ratio √φ ≈ 1.272 (φ itself gives steps too large for text)
//   - body line height = φ; headings = 1 + φ⁻³; display heading = 1 + φ⁻⁴
//   - container widths: 610 (read), 987 (app), 1597 (wide), all Fibonacci
//   - columns: 8 (desktop), 5 (tablet), 3 (mobile), all Fibonacci
//   - section heights: 61.8 / 100 / 161.8 svh
//   - golden rectangle: remove one square per step (left, top, right, bottom); the remainder is golden again
//   - spiral: one quarter circle per square; the eye is the limit point

export const PHI = (1 + Math.sqrt(5)) / 2;
const round = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

export function fibonacci(count) {
  const out = [1, 2];
  while (out.length < count) out.push(out[out.length - 1] + out[out.length - 2]);
  return out.slice(0, count);
}

export const SPACING_PX = [2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377];
export const RADIUS_PX = [3, 5, 8, 13];
export const CONTAINERS = { read: 610, app: 987, wide: 1597 };
export const COLUMNS = { desktop: 8, tablet: 5, mobile: 3 };
export const GUTTERS = { desktop: 34, tablet: 21, mobile: 13 };
export const SECTION_SVH = [61.8, 100, 161.8];

export function typeScale(base = 16, steps = 7) {
  const ratio = Math.sqrt(PHI);
  const out = [];
  for (let i = -2; i <= steps; i++) out.push({ step: i, px: round(base * ratio ** i, 1), rem: round((base * ratio ** i) / 16, 3) });
  return out;
}

export const LINE_HEIGHT = { body: round(PHI, 3), heading: round(1 + PHI ** -3, 3), display: round(1 + PHI ** -4, 3) };

// ---------- golden rectangle and spiral ----------
const SIDES = ['left', 'top', 'right', 'bottom']; // clockwise

export function spiral(width, height, count = 8, start) {
  let w = width, h = height, x = 0, y = 0;
  let idx = start !== undefined ? SIDES.indexOf(start) : (width >= height ? 0 : 1);
  const squares = [];
  for (let i = 0; i < count; i++) {
    const s = Math.min(w, h);
    const side = SIDES[idx % 4];
    const next = SIDES[(idx + 1) % 4];
    let sq;
    if (side === 'left') { sq = { x, y, s }; x += s; w -= s; }
    else if (side === 'top') { sq = { x, y, s }; y += s; h -= s; }
    else if (side === 'right') { sq = { x: x + w - s, y, s }; w -= s; }
    else { sq = { x, y: y + h - s, s }; h -= s; }
    // arc center: square corner on the cut edge, on the side away from the next square
    let cx, cy, ax, ay, bx, by;
    if (side === 'left' || side === 'right') {
      cx = side === 'left' ? sq.x + s : sq.x;
      cy = next === 'top' ? sq.y + s : sq.y;
      ax = cx; ay = next === 'top' ? sq.y : sq.y + s;           // other end of the cut edge
      bx = side === 'left' ? sq.x : sq.x + s; by = cy;          // corner on the perpendicular edge
    } else {
      cy = side === 'top' ? sq.y + s : sq.y;
      cx = next === 'right' ? sq.x : sq.x + s;
      ay = cy; ax = next === 'right' ? sq.x + s : sq.x;
      by = side === 'top' ? sq.y : sq.y + s; bx = cx;
    }
    // endpoint order: clockwise on screen (y down) = cross product > 0
    const cross = (ax - cx) * (by - cy) - (ay - cy) * (bx - cx);
    const [p0, p1] = cross > 0 ? [[ax, ay], [bx, by]] : [[bx, by], [ax, ay]];
    squares.push({ i: i + 1, side, ...sq, center: [cx, cy], from: p0, to: p1 });
    idx++;
  }
  // eye: center of the remaining rectangle after many steps
  let ew = width, eh = height, ex = 0, ey = 0, ei = idx;
  for (let k = 0; k < 60; k++) {
    const s = Math.min(ew, eh), sd = SIDES[ei % 4];
    if (sd === 'left') { ex += s; ew -= s; } else if (sd === 'top') { ey += s; eh -= s; }
    else if (sd === 'right') { ew -= s; } else { eh -= s; }
    ei++;
  }
  const eye = [ex + ew / 2, ey + eh / 2];
  return { width, height, squares, eye, remainder: { x, y, w, h } };
}

export function goldenRect(width, portrait = false) {
  return portrait ? { width, height: width * PHI } : { width, height: width / PHI };
}

export function checkRatio(a, b, tol = 0.03) {
  const ratio = a / b;
  const near = Math.max(ratio, 1 / ratio);
  const dev = Math.abs(near - PHI) / PHI;
  return { ratio: round(ratio, 4), deviation: round(dev, 4), ok: dev <= tol };
}

// ---------- outputs ----------
export function build({ width = 1440, base = 16, portrait = false, steps = 7 } = {}) {
  const rect = goldenRect(width, portrait);
  const sp = spiral(rect.width, rect.height, 8);
  const gSmall = width < 640 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';
  return {
    phi: round(PHI, 6), width, base, portrait, rect, spacing: SPACING_PX, radius: RADIUS_PX,
    type: typeScale(base, steps), lineHeight: LINE_HEIGHT, containers: CONTAINERS, columns: COLUMNS,
    gutters: GUTTERS, breakpointClass: gSmall, sectionSvh: SECTION_SVH,
    split: { main: round(100 / PHI, 2), side: round(100 / PHI ** 2, 2), css: `${round(PHI, 3)}fr 1fr` },
    spiral: { ...sp, eyePct: [round((sp.eye[0] / rect.width) * 100, 2), round((sp.eye[1] / rect.height) * 100, 2)] },
  };
}

function toMd(m) {
  const L = [];
  L.push(`# Golden layout — ${m.width} px, base ${m.base} px, ${m.portrait ? 'portrait' : 'landscape'}`, '');
  L.push(`φ = ${m.phi}. Golden rectangle: **${m.rect.width} × ${round(m.rect.height)}**.`, '');
  L.push('## Spacing (Fibonacci, px)', '', m.spacing.map((v, i) => `\`space-${i + 1}\` ${v}`).join(' · '), '');
  L.push(`Radius: ${m.radius.join(' · ')} px. Gutters: desktop ${m.gutters.desktop}, tablet ${m.gutters.tablet}, mobile ${m.gutters.mobile} px.`, '');
  L.push('## Type (ratio √φ)', '', '| Step | px | rem |', '|---|---|---|');
  for (const t of m.type) L.push(`| ${t.step} | ${t.px} | ${t.rem} |`);
  L.push('', `Line height: body ${m.lineHeight.body}, heading ${m.lineHeight.heading}, display ${m.lineHeight.display}.`, '');
  L.push('## Grid', '', `Containers: read ${m.containers.read}, app ${m.containers.app}, wide ${m.containers.wide} px. Columns: ${m.columns.desktop} / ${m.columns.tablet} / ${m.columns.mobile} (desktop / tablet / mobile).`);
  L.push(`Golden split: text ${m.split.main} % · media ${m.split.side} % (\`grid-template-columns: ${m.split.css}\`). Section heights: ${m.sectionSvh.join(' / ')} svh.`, '');
  L.push('## Spiral', '', `Eye at ${m.spiral.eyePct[0]} % of the width, ${m.spiral.eyePct[1]} % of the height.`, '', '| # | side | x | y | square side |', '|---|---|---|---|---|');
  for (const s of m.spiral.squares) L.push(`| ${s.i} | ${s.side} | ${round(s.x)} | ${round(s.y)} | ${round(s.s)} |`);
  return L.join('\n') + '\n';
}

function toCss(m) {
  const L = [':root {', `  --phi: ${m.phi};`];
  m.spacing.forEach((v, i) => L.push(`  --space-${i + 1}: ${v}px;`));
  m.radius.forEach((v, i) => L.push(`  --radius-${i + 1}: ${v}px;`));
  m.type.forEach((t) => L.push(`  --text-${t.step < 0 ? 'm' + -t.step : t.step}: ${t.rem}rem;`));
  L.push(`  --leading-body: ${m.lineHeight.body};`, `  --leading-heading: ${m.lineHeight.heading};`, `  --leading-display: ${m.lineHeight.display};`);
  L.push(`  --container-read: ${m.containers.read}px;`, `  --container-app: ${m.containers.app}px;`, `  --container-wide: ${m.containers.wide}px;`);
  L.push(`  --cols: ${m.columns.mobile}; --gutter: ${m.gutters.mobile}px;`, `  --split-golden: ${m.split.css};`);
  L.push(`  --section-short: 61.8svh; --section-full: 100svh; --section-tall: 161.8svh;`, '}');
  L.push('@media (min-width: 640px) { :root { --cols: 5; --gutter: 21px; } }', '@media (min-width: 1024px) { :root { --cols: 8; --gutter: 34px; } }');
  return L.join('\n') + '\n';
}

function toTailwind(m) {
  const spacing = {}; m.spacing.forEach((v, i) => (spacing[i + 1] = `${v}px`));
  const fontSize = {}; m.type.forEach((t) => (fontSize[t.step < 0 ? `m${-t.step}` : `${t.step}`] = `${t.rem}rem`));
  return `// tailwind.config.js — extend\nmodule.exports = ${JSON.stringify({ theme: { extend: { spacing, fontSize, lineHeight: { body: m.lineHeight.body, heading: m.lineHeight.heading, display: m.lineHeight.display }, maxWidth: { read: `${m.containers.read}px`, app: `${m.containers.app}px`, wide: `${m.containers.wide}px` }, borderRadius: Object.fromEntries(m.radius.map((v, i) => [i + 1, `${v}px`])) } } }, null, 2)};\n`;
}

function toSvg(m) {
  const { width: W, height: H } = m.rect;
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" fill="none" stroke-width="1.5">`, `<rect width="${W}" height="${H}" stroke="#888"/>`];
  for (const s of m.spiral.squares) {
    parts.push(`<rect x="${round(s.x)}" y="${round(s.y)}" width="${round(s.s)}" height="${round(s.s)}" stroke="#bbb"/>`);
    const cross = (s.from[0] - s.center[0]) * (s.to[1] - s.center[1]) - (s.from[1] - s.center[1]) * (s.to[0] - s.center[0]);
    parts.push(`<path d="M${round(s.from[0])} ${round(s.from[1])} A${round(s.s)} ${round(s.s)} 0 0 ${cross > 0 ? 1 : 0} ${round(s.to[0])} ${round(s.to[1])}" stroke="#d4a017" stroke-width="2.5"/>`);
  }
  parts.push(`<circle cx="${round(m.spiral.eye[0])}" cy="${round(m.spiral.eye[1])}" r="6" fill="#d4a017" stroke="none"/>`, '</svg>');
  return parts.join('\n') + '\n';
}

function main(argv) {
  if (argv[0] === 'check') {
    const [a, b] = [Number(argv[1]), Number(argv[2])];
    const ti = argv.indexOf('--tol');
    const tol = ti >= 0 ? Number(argv[ti + 1]) : 0.03;
    if (!(a > 0) || !(b > 0)) { console.error('Usage: golden-layout.mjs check <a> <b> [--tol 0.03] (two numbers > 0)'); return 2; }
    const r = checkRatio(a, b, tol);
    console.log(`${a} / ${b} = ${r.ratio} ; deviation from φ: ${(r.deviation * 100).toFixed(1)} % ; ${r.ok ? 'OK' : 'OUT OF TOLERANCE'}`);
    return r.ok ? 0 : 1;
  }
  const arg = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
  const width = Number(arg('--width', 1440)), base = Number(arg('--base', 16)), steps = Number(arg('--steps', 7));
  const format = arg('--format', 'md');
  if (!(width >= 200 && width <= 4000) || !(base >= 10 && base <= 32) || !(steps >= 3 && steps <= 12) || !['md', 'css', 'tailwind', 'json', 'svg'].includes(format)) {
    console.error('Invalid arguments. --width 200..4000, --base 10..32, --steps 3..12, --format md|css|tailwind|json|svg');
    return 2;
  }
  const m = build({ width, base, steps, portrait: argv.includes('--portrait') });
  process.stdout.write({ md: toMd, css: toCss, tailwind: toTailwind, svg: toSvg, json: (x) => JSON.stringify(x, null, 2) + '\n' }[format](m));
  return 0;
}

import { fileURLToPath } from 'node:url';
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main(process.argv.slice(2));
