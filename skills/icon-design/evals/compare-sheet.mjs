// Adapté de Jaksenc/icon-design (licence MIT, © 2026 Jaksen) — porté de Python en Node.
/**
 * Build a blinded Review sheet from two folders of SVGs.
 *
 * Usage:
 *   node evals/compare-sheet.mjs --task-id <id> --title <title> --arm baseline=<dir> --arm candidate=<dir>
 *     --out <review.html> --key <reveal-key.json> [--suite core|hillclimb|codebase] [--fixture <dir>]
 *     [--sizes 16,24] [--seed <text>]
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import * as tool from '../scripts/icon-tool.mjs';
import {
  ArgumentTypeError, SUITES, UsageError, ValueError, casefold, dumps, errorText, fixtureDirectory, iconLabel, isDir,
  isExpectedError, isMain, iterdir, loadSuite, localFile, nameOf, namedSize, parseArgs, pathParts, pyPathStr,
  resolvePath, sortPaths, suffixOf, truthy, get, has,
} from './grade.mjs';
import { HOST_PATH, RUN_LABEL, SVG_GEOMETRY } from './blind.mjs';

const ARM_NAMES = ['baseline', 'candidate'];
const THEMES = ['Light', 'Dark'];
const PRIVATE_WORDS = /(?<![^\W_])(?:[cC][aA][nN][dD][iI][dD][aA][tT][eE]|[mM][aA][iI][nN]|[bB][rR][aA][nN][cC][hH])(?![^\W_])/;
const IDENTITY_PATTERNS = [HOST_PATH, RUN_LABEL, PRIVATE_WORDS];
const SVG_METADATA = new Set([`{${tool.NS}}title`, `{${tool.NS}}desc`]);
const ENLARGED_SIZE = 64;

const PAGE = (title, sections) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Review sheet</title>
<style>
  * { box-sizing: border-box }
  html, body { margin: 0; background: transparent }
  body { color: var(--foreground, #20232a); font: 14px/1.5 var(--font-sans, system-ui, sans-serif) }
  .page { max-width: 1500px; margin: auto; padding: 4px 0 }
  p, h1, h2, h3, h4 { margin: 0 }
  h1 { font-size: 22px; line-height: 1.25 }
  h2 { font-size: 16px }
  h3 { font-size: 13px; margin-block: 12px 6px }
  h4 { font-size: 12px; margin-bottom: 6px }
  .kicker { margin-bottom: 2px; font-size: 12px; color: var(--muted-foreground, #535965) }
  .squint-label { display: inline-block; margin: 10px 0 8px; font-size: 13px; font-weight: 600; cursor: pointer }
  .measure, .glyph-card { margin-block: 10px; background: var(--card, #ffffff); color: var(--card-foreground, #20232a);
    border: 1px solid var(--border, #d7d9df); border-radius: var(--radius, 10px); padding: 12px }
  .glyph-card > h3 { margin-block: 0 8px; overflow-wrap: anywhere }
  .arms, .samples { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px }
  .theme { min-width: 0; padding: 8px 10px; border: 1px solid #d7d9df;
    border-radius: 6px; background: #ffffff; color: #20232a }
  .dark { background: #191919; color: #f4f5f7; border-color: #2f3239 }
  .theme + .theme { margin-top: 6px }
  .samples .theme { margin: 0; padding: 8px 10px; display: grid; gap: 6px; align-content: start }
  .theme-name, .diagnostic-size { display: block; font-size: 11px; margin-bottom: 2px; opacity: .75 }
  .toolbar { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; padding: 4px 6px }
  .use-glyph { display: inline-flex; gap: 6px; align-items: center; min-height: 24px; font-size: 12px; line-height: 1.25 }
  .toolbar .use-glyph { flex: none; min-width: 0; max-width: 100%; position: relative }
  .toolbar svg, .diagnostic svg { max-width: 100%; height: auto }
  .fixture-divider::before { content: ""; position: absolute; inset-block: 2px; left: -6px;
    border-left: 1px solid currentColor; opacity: .22 }
  .missing-glyph { display: grid; place-items: center; border: 1px dashed currentColor; line-height: 1 }
  svg { display: block; flex: none }
  .samples .use-glyph { display: flex; align-items: center; gap: 6px; overflow-wrap: break-word }
  .diagnostic { margin: 0; padding-top: 6px; border-top: 1px solid #8884; display: flex; align-items: center; gap: 8px }
  .static-squint svg, #squint:checked ~ .content .use-glyph svg { filter: blur(var(--squint-blur)) }
  .missing { border: 1px dashed currentColor; padding: 1px 4px; font-size: 11px }
  :focus-visible { outline: 2px solid #4d78bc; outline-offset: 2px }
  @media (min-width: 721px) {
    .families { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 10px }
  }
  @media (max-width: 720px) { .arms { grid-template-columns: minmax(0, 1fr) } }
  @media (max-width: 300px) { .samples { grid-template-columns: minmax(0, 1fr) } }
</style>
</head>
<body>
<div class="page">
  <header><p class="kicker">Review sheet</p><h1>${title}</h1></header>
  <input type="checkbox" id="squint"> <label class="squint-label" for="squint">Squint (blur)</label>
  <div class="content">${sections}</div>
</div>
</body>
</html>
`;

/** html.escape(value) with quote=True */
export const escapeHtml = (value) => value
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#x27;');

export function parseSizes(value) {
  const fields = value.split(',').map((field) => field.trim());
  if (fields.some((field) => !/^[0-9]+$/.test(field) || Number.parseInt(field, 10) <= 0)) {
    throw new ArgumentTypeError('sizes must be comma-separated positive integers');
  }
  return [...new Set(fields.map((field) => Number.parseInt(field, 10)))];
}

function checkedDirectory(directory) {
  if (!isDir(directory)) throw new ValueError(`Expected an existing SVG directory: ${pyPathStr(directory)}`);
  return resolvePath(directory);
}

export function armDirectories(values) {
  const arms = {};
  for (const value of values) {
    const cut = value.indexOf('=');
    const name = cut === -1 ? value : value.slice(0, cut);
    const directory = cut === -1 ? '' : value.slice(cut + 1);
    if (!ARM_NAMES.includes(name) || !directory || Object.hasOwn(arms, name)) {
      throw new ValueError('Supply each arm once as baseline=<dir> and candidate=<dir>');
    }
    arms[name] = checkedDirectory(directory);
  }
  if (!ARM_NAMES.every((name) => Object.hasOwn(arms, name)) || Object.keys(arms).length !== ARM_NAMES.length) {
    throw new ValueError('Supply each arm once as baseline=<dir> and candidate=<dir>');
  }
  if (new Set(Object.values(arms)).size !== ARM_NAMES.length) throw new ValueError('Use a separate directory for each arm');
  return arms;
}

export function loadGlyphs(folder, inputPaths) {
  const glyphs = new Map();
  for (const file of sortPaths(iterdir(folder))) {
    if (casefold(suffixOf(file)) !== '.svg') continue;
    try {
      const svg = tool.svgText(localFile(folder, nameOf(file)));
      for (const node of svg.iter()) {
        node.text = null;
        node.tail = null;
        node.children = node.children.filter((child) => !SVG_METADATA.has(child.tag));
      }
      for (const node of svg.iter()) {
        const geometry = Object.hasOwn(SVG_GEOMETRY, node.tag.slice(node.tag.lastIndexOf('}') + 1))
          ? SVG_GEOMETRY[node.tag.slice(node.tag.lastIndexOf('}') + 1)] : undefined;
        for (const [name, value] of node.attrib) {
          if (name === geometry) continue;
          if (IDENTITY_PATTERNS.some((pattern) => pattern.test(value))
              || [...inputPaths].some((item) => casefold(value).includes(item))) {
            throw new ValueError('review identity metadata in SVG attributes');
          }
        }
      }
      glyphs.set(nameOf(file), svg);
    } catch (error) {
      if (!isExpectedError(error)) throw error;
      throw new ValueError(`${nameOf(file)}: ${errorText(error)}`);
    }
  }
  return glyphs;
}

export function safeText(value, folders) {
  for (const folder of [...folders].sort((a, b) => pyPathStr(b).length - pyPathStr(a).length)) {
    if (pathParts(folder).length > 1) {
      value = value.replace(new RegExp(pyPathStr(folder).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '[redacted]');
    }
    const name = nameOf(pyPathStr(folder) === '.' ? '' : pyPathStr(folder));
    if (name) value = value.replace(new RegExp(`(?<!\\w)${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\w)`, 'gi'), '[redacted]');
  }
  for (const pattern of IDENTITY_PATTERNS) value = value.replace(new RegExp(pattern.source, `${pattern.flags}g`), '[redacted]');
  return escapeHtml(value);
}

/** f"{value:.2f}" with Python's round-half-to-even on the exact binary value. */
export function fixed2(value) {
  const exact = value.toFixed(40);
  const [whole, fraction] = exact.split('.');
  const kept = fraction.slice(0, 2);
  const rest = fraction.slice(2);
  const tie = rest[0] === '5' && /^0*$/.test(rest.slice(1));
  if (!tie) return value.toFixed(2);
  const even = Number.parseInt(kept, 10) % 2 === 0;
  return even ? `${whole}.${kept}` : value.toFixed(2);
}

// Match the Gallery's size-scaled blur.
export const blurAt = (size) => `--squint-blur:${fixed2(Math.max(0.8, size * 0.075))}px`;

const glyphMarkup = (svg, size) => (svg ? tool.glyph(svg, size) : '<span class="missing">Missing SVG</span>');

const useGlyph = (svg, size, label, filename) => `<span class="use-glyph" title="${filename}">${glyphMarkup(svg, size)}<span>${label}</span></span>`;

const themePanel = (theme, content) => `<div class="theme ${theme.toLowerCase()}"><span class="theme-name">${theme}</span>${content}</div>`;

const armColumns = (columns) => `<div class="arms">${columns.map((content, i) => `<section><h4>Arm ${'AB'[i]}</h4>${content}</section>`).join('')}</div>`;

function toolbarGlyph(svg, size, filename, divider) {
  const classes = divider ? 'use-glyph fixture-divider' : 'use-glyph';
  let label = filename;
  let icon;
  if (!svg) {
    label += ' (Missing SVG)';
    icon = `<span class="missing-glyph" style="width:${size}px;height:${size}px" aria-hidden="true">×</span>`;
  } else {
    icon = glyphMarkup(svg, size);
  }
  return `<span class="${classes}" role="img" aria-label="${label}" title="${filename}">${icon}</span>`;
}

function familyRows(size, names, glyphs, fixture, filenames) {
  const firstTarget = names.find((name) => !fixture.has(name)) ?? null;
  const showDivider = fixture.has(names[0]);
  const columns = glyphs.map((arm) => {
    const row = names.map((name) => toolbarGlyph(arm.get(name), size, filenames.get(name), showDivider && name === firstTarget)).join('');
    return THEMES.map((theme) => themePanel(theme, `<div class="toolbar" role="group" aria-label="${theme} toolbar">${row}</div>`)).join('');
  });
  const comparison = armColumns(columns);
  return `<section class="measure" style="${blurAt(size)}"><h2>${size} px Use size</h2>`
    + `<h3>Family row</h3>${comparison}`
    + `<div class="static-squint"><h3>Squint (blurred at Use size)</h3>${comparison}</div></section>`;
}

function iconCard(name, sizes, glyphs, label, filename) {
  const columns = glyphs.map((arm) => {
    const svg = arm.get(name);
    const views = sizes.map((size) => `<div style="${blurAt(size)}"><span class="diagnostic-size">${size} px</span>${useGlyph(svg, size, label, filename)}</div>`).join('');
    const enlarged = `<figure class="diagnostic"><figcaption class="diagnostic-size">${ENLARGED_SIZE} px</figcaption>${glyphMarkup(svg, ENLARGED_SIZE)}</figure>`;
    return `<div class="samples">${THEMES.map((theme) => themePanel(theme, `<div>${views}</div>${enlarged}`)).join('')}</div>`;
  });
  return `<article class="glyph-card"><h3>${filename}</h3>${armColumns(columns)}</article>`;
}

/** A canonical form of one XML document: equal documents give equal strings whatever their attribute order. */
export function canonicalize(markup) {
  const write = (node) => {
    const attributes = [...node.attrib].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, value]) => ` ${key}=${JSON.stringify(value)}`).join('');
    return `<${node.tag}${attributes}>${node.text ?? ''}${node.children.map(write).join('')}</${node.tag}>${node.tail ?? ''}`;
  };
  return write(tool.fromstring(markup));
}

export function reviewSheet(title, sizes, fixture, glyphs, expected, folders) {
  const union = new Set([...glyphs[0].keys(), ...glyphs[1].keys()]);
  const names = [...new Set([...fixture.keys(), ...expected, ...[...union].sort()])];
  if (!names.length) throw new ValueError('No SVG files to compare');
  const labels = new Map(names.map((name) => [name, safeText(iconLabel(name), folders)]));
  const filenames = new Map(names.map((name) => [name, safeText(name, folders)]));
  const useSizes = new Map(names.map((name) => [name, sizes.filter((size) => [null, size].includes(namedSize(name)))]));
  const families = [];
  for (const size of sizes) {
    const family = names.filter((name) => useSizes.get(name).includes(size));
    if (family.length) families.push(familyRows(size, family, glyphs, fixture, filenames));
  }
  const changedFixtures = [...fixture.keys()].filter(
    (name) => canonicalize(glyphMarkup(glyphs[0].get(name), ENLARGED_SIZE)) !== canonicalize(glyphMarkup(glyphs[1].get(name), ENLARGED_SIZE)),
  );
  const cardNames = [...names.filter((name) => !fixture.has(name)), ...changedFixtures];
  const cards = cardNames.map((name) => iconCard(name, useSizes.get(name), glyphs, labels.get(name), filenames.get(name)));
  const sections = `<div class="families">${families.join('')}</div><section><h2>Per-icon comparison</h2>${cards.join('')}</section>`;
  return PAGE(safeText(title, folders), sections);
}

export function writeOutputs(out, key, html, metadata) {
  if (samePathResolved(out, key)) throw new ValueError('Use separate paths for the Review sheet and reveal key');
  const created = [];
  try {
    for (const [file, content] of [[key, `${dumps(metadata, 2)}\n`], [out, html]]) {
      const handle = fs.openSync(file, 'wx');
      created.push(file);
      try {
        fs.writeSync(handle, content, null, 'utf8');
      } finally {
        fs.closeSync(handle);
      }
    }
  } catch (error) {
    for (const file of created) fs.unlinkSync(file);
    throw error;
  }
}

const samePathResolved = (a, b) => (process.platform === 'win32'
  ? resolvePath(a).toLowerCase() === resolvePath(b).toLowerCase() : resolvePath(a) === resolvePath(b));

// --- random.Random(seed).shuffle(...) -------------------------------------------------

/** CPython's Mersenne Twister, enough to repeat random.Random(str).shuffle(). */
class MersenneTwister {
  constructor(seed) {
    const bytes = Buffer.from(seed, 'utf8');
    const digest = crypto.createHash('sha512').update(bytes).digest();
    let big = BigInt(`0x${Buffer.concat([bytes, digest]).toString('hex')}`);
    const key = [];
    do {
      key.push(Number(big & 0xffffffffn));
      big >>= 32n;
    } while (big > 0n);
    this.state = new Uint32Array(624);
    this.index = 624;
    this.initGenrand(19650218);
    this.initByArray(key);
  }

  initGenrand(seed) {
    const mt = this.state;
    mt[0] = seed >>> 0;
    for (let i = 1; i < 624; i += 1) {
      const previous = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = (Math.imul(1812433253, previous) + i) >>> 0;
    }
    this.index = 624;
  }

  initByArray(key) {
    const mt = this.state;
    let i = 1;
    let j = 0;
    for (let k = Math.max(624, key.length); k > 0; k -= 1) {
      const previous = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = ((mt[i] ^ Math.imul(previous, 1664525)) + key[j] + j) >>> 0;
      i += 1;
      j += 1;
      if (i >= 624) {
        mt[0] = mt[623];
        i = 1;
      }
      if (j >= key.length) j = 0;
    }
    for (let k = 623; k > 0; k -= 1) {
      const previous = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = ((mt[i] ^ Math.imul(previous, 1566083941)) - i) >>> 0;
      i += 1;
      if (i >= 624) {
        mt[0] = mt[623];
        i = 1;
      }
    }
    mt[0] = 0x80000000;
    this.index = 624;
  }

  nextUint32() {
    const mt = this.state;
    if (this.index >= 624) {
      for (let k = 0; k < 624; k += 1) {
        const y = (mt[k] & 0x80000000) | (mt[(k + 1) % 624] & 0x7fffffff);
        mt[k] = mt[(k + 397) % 624] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0);
      }
      this.index = 0;
    }
    let y = mt[this.index];
    this.index += 1;
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    y ^= y >>> 18;
    return y >>> 0;
  }

  randbelow(n) {
    const bits = n.toString(2).length;
    let r = this.nextUint32() >>> (32 - bits);
    while (r >= n) r = this.nextUint32() >>> (32 - bits);
    return r;
  }

  shuffle(items) {
    for (let i = items.length - 1; i >= 1; i -= 1) {
      const j = this.randbelow(i + 1);
      [items[i], items[j]] = [items[j], items[i]];
    }
  }
}

export const shuffleWithSeed = (items, seed) => {
  new MersenneTwister(seed).shuffle(items);
  return items;
};

const SPEC = {
  prog: 'compare-sheet.mjs',
  description: 'Build a blinded Review sheet from two folders of SVGs.',
  options: undefined,
};

const OPTIONS = [
  { names: ['--suite'], dest: 'suite', choices: Object.keys(SUITES), default: 'hillclimb' },
  { names: ['--task-id'], dest: 'task_id', required: true },
  { names: ['--title'], dest: 'title', required: true },
  { names: ['--arm'], dest: 'arm', required: true, action: 'append' },
  { names: ['--fixture'], dest: 'fixture' },
  { names: ['--sizes'], dest: 'sizes', type: parseSizes },
  { names: ['--seed'], dest: 'seed', help: 'Repeat the same blinded assignment with this seed' },
  { names: ['--out'], dest: 'out', required: true },
  { names: ['--key'], dest: 'key', required: true },
];

export function main(argv = process.argv.slice(2)) {
  let args;
  try {
    args = parseArgs({ ...SPEC, options: OPTIONS, positionals: [] }, argv);
  } catch (error) {
    if (error instanceof UsageError) return 2;
    throw error;
  }
  if (args.help) return 0;
  try {
    if (!args.task_id.trim() || !args.title.trim()) throw new ValueError('Task ID and title must be nonempty');
    const arms = armDirectories(args.arm);
    const task = get(loadSuite(args.suite), args.task_id, {});
    const sizes = args.sizes && args.sizes.length ? args.sizes : get(task, 'sizes', [16, 24]);
    let fixturePath = args.fixture ?? fixtureDirectory(task);
    if (!args.fixture && truthy(get(task, 'comparison_fixture'))) fixturePath = path.join(fixturePath, task.comparison_fixture);
    const fixture = fixturePath ? checkedDirectory(fixturePath) : null;
    let folders = [...Object.values(arms), ...args.arm.map((arm) => arm.slice(arm.indexOf('=') + 1))];
    if (fixture) folders = [...folders, fixture, fixturePath];
    const inputPaths = new Set(folders.filter((folder) => pathParts(folder).length > 1).map((folder) => casefold(pyPathStr(folder))));
    const shared = fixture ? loadGlyphs(fixture, inputPaths) : new Map();
    const seed = args.seed !== null ? args.seed : crypto.randomBytes(16).toString('hex');
    const order = shuffleWithSeed([...ARM_NAMES], seed);
    const glyphs = order.map((name) => new Map([...shared, ...loadGlyphs(arms[name], inputPaths)]));
    const expected = has(task, 'expected_svgs')
      ? task.expected_svgs
      : get(task, 'render_targets', []).filter((target) => suffixOf(target.path) === '.svg').map((target) => nameOf(target.path));
    const sheet = reviewSheet(args.title, sizes, shared, glyphs, expected, folders);
    const metadata = { A: order[0], B: order[1], task_id: args.task_id, title: args.title, sizes, seed };
    writeOutputs(args.out, args.key, sheet, metadata);
    return 0;
  } catch (error) {
    if (!isExpectedError(error)) throw error;
    process.stderr.write(`${errorText(error)}\n`);
    return 2;
  }
}

if (isMain(import.meta.url)) process.exitCode = main();
