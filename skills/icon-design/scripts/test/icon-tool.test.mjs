// Adapté de Jaksenc/icon-design (licence MIT, © 2026 Jaksen) — porté de Python en Node.
// Usage : node --test skills/icon-design/scripts/test/icon-tool.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import * as iconTool from '../icon-tool.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TOOL = path.resolve(HERE, '..', 'icon-tool.mjs');
const EXAMPLES = path.resolve(HERE, '..', '..', 'examples', 'basic');
const SVG_NS = 'http://www.w3.org/2000/svg';

const clone = (value) => JSON.parse(JSON.stringify(value));
const count = (haystack, needle) => haystack.split(needle).length - 1;
const sorted = (values) => [...values].sort();

function spawnTool(args) {
  return spawnSync(process.execPath, [TOOL, ...args.map(String)], { encoding: 'utf8' });
}

function* walk(el) {
  yield* el.iter();
}
function childrenWithClass(el, tag, cls) {
  return el.children.filter((c) => c.tag === tag && c.get('class') === cls);
}
function findFirst(el, predicate) {
  for (const node of walk(el)) if (node !== el && predicate(node)) return node;
  return null;
}
function findAllDeep(el, predicate) {
  return [...walk(el)].filter((node) => node !== el && predicate(node));
}
function mainOf(output) {
  return iconTool.ET.fromstring(/<main>.*?<\/main>/s.exec(output)[0]);
}
function section(main, theme) {
  return childrenWithClass(main, 'section', `theme ${theme}`)[0];
}

describe('RegistryTests', () => {
  let temp;
  let base;
  let manifest;
  let data;

  beforeEach(() => {
    temp = fs.mkdtempSync(path.join(os.tmpdir(), 'icon-tool-'));
    base = path.join(temp, 'set');
    fs.cpSync(EXAMPLES, base, { recursive: true });
    manifest = path.join(base, 'icons.json');
    data = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  });
  afterEach(() => fs.rmSync(temp, { recursive: true, force: true }));

  const check = () => {
    fs.writeFileSync(manifest, JSON.stringify(data));
    return iconTool.inspect(manifest);
  };
  const generateGallery = () => {
    const dest = path.join(temp, 'review.html');
    const proc = spawnTool(['gallery', manifest, '--out', dest]);
    assert.equal(proc.status, 0, proc.stdout + proc.stderr);
    return fs.readFileSync(dest, 'utf8');
  };

  test('test_sample', () => {
    const [errors, rows] = check();
    assert.deepEqual(errors, []);
    assert.equal(rows.length, 9);
  });

  test('test_check_accepts_legacy_options_before_the_command', () => {
    const proc = spawnTool(['--sizes', '16,24', 'check', manifest]);
    assert.equal(proc.status, 0, proc.stdout + proc.stderr);
    assert.deepEqual(JSON.parse(proc.stdout), { ok: true, variants: 9, errors: [] });
  });

  test('test_duplicate_id_alias_and_variant', () => {
    data.icons.push(clone(data.icons[0]));
    data.icons[1].aliases = ['search'];
    data.icons[1].variants.push(clone(data.icons[1].variants[0]));
    const [errors] = check();
    assert.ok(errors.some((e) => e.includes('duplicate id or alias')));
    assert.ok(errors.some((e) => e.includes('duplicate variant')));
  });

  test('test_missing_and_orphan', () => {
    fs.unlinkSync(path.join(base, 'search-16.svg'));
    fs.writeFileSync(path.join(base, 'unused.svg'), '<svg/>');
    const [errors] = check();
    assert.ok(errors.some((e) => e.includes('search-16.svg')));
    assert.ok(errors.some((e) => e.includes('unregistered SVG')));
  });

  test('test_concept', () => {
    data.concepts.find = 'missing';
    assert.ok(check()[0].some((e) => e.includes('unresolved concept')));
  });

  test('test_escape_path_and_symlink', () => {
    const outer = path.join(temp, 'outer.svg');
    fs.copyFileSync(path.join(base, 'search-16.svg'), outer);
    data.icons[0].variants[0].file = '../outer.svg';
    assert.ok(check()[0].some((e) => e.includes('stay inside')));
    let linked = 'link.svg';
    try {
      fs.symlinkSync(outer, path.join(base, 'link.svg'), 'file');
    } catch (error) {
      // Windows without symlink privilege: a directory junction escapes the manifest directory the same way.
      if (error.code !== 'EPERM') throw error;
      fs.mkdirSync(path.join(temp, 'outside'));
      fs.copyFileSync(outer, path.join(temp, 'outside', 'link.svg'));
      fs.symlinkSync(path.join(temp, 'outside'), path.join(base, 'linkdir'), 'junction');
      linked = 'linkdir/link.svg';
    }
    data.icons[0].variants[0].file = linked;
    assert.ok(check()[0].some((e) => e.includes('stay inside')));
  });

  test('test_invalid_svgs', () => {
    for (const svg of [
      '<svg',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 0 16"><path d="M0 0"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d=""/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><script>alert(1)</script></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M0 0" fill="url(https://example.com)"/></svg>',
    ]) {
      fs.writeFileSync(path.join(base, 'search-16.svg'), svg);
      assert.ok(check()[0].length > 0, svg);
    }
  });

  test('test_gallery_escapes_metadata_and_has_both_themes', () => {
    data.icons[0].tags = ['"><script>alert(1)</script>'];
    const [errors, rows] = check();
    assert.deepEqual(errors, []);
    const output = iconTool.gallery(rows);
    assert.ok(!output.includes('<script>alert(1)</script>'));
    assert.ok(output.includes('&lt;script&gt;'));
    assert.ok(output.includes('theme light'));
    assert.ok(output.includes('theme dark'));
    assert.equal(count(output, 'aria-hidden="true"'), 126);
  });

  test('test_gallery_shows_every_variant_in_a_family_row_above_each_card_list', () => {
    const output = generateGallery();
    const main = mainOf(output);
    const expected = data.icons.flatMap((icon) => icon.variants.map((variant) => [icon.id, variant.size, variant.style]));
    const metadata = ['data-search', 'data-style', 'data-master', 'data-ratio'];

    for (const theme of ['light', 'dark']) {
      const panel = section(main, theme);
      const row = panel.children.find((c) => c.get('class') === 'family-row');
      assert.ok(row, `${theme} panel needs a family row`);
      const cards = childrenWithClass(panel, 'article', 'card');
      assert.ok(panel.children.indexOf(row) < panel.children.indexOf(cards[0]));
      assert.equal(row.children.length, expected.length);
      assert.equal(cards.length, expected.length);
      row.children.forEach((entry, index) => {
        const card = cards[index];
        const [icon, master, style] = expected[index];
        const label = `${icon} · ${master} master · ${style}`;
        assert.ok(metadata.every((key) => entry.get(key)));
        assert.deepEqual(metadata.map((key) => entry.get(key)), metadata.map((key) => card.get(key)));
        assert.ok(entry.get('data-search').startsWith(label));
        assert.equal(entry.get('data-style'), style);
        assert.equal(entry.get('data-master'), String(master));
        const icons = entry.children.filter((c) => c.tag === `{${SVG_NS}}svg`);
        assert.equal(icons.length, 1);
        assert.equal(icons[0].get('aria-label'), label);
        const title = icons[0].children.find((c) => c.tag === `{${SVG_NS}}title`);
        assert.equal(title.text, label);
      });
    }
    const css = /<style>(.*?)<\/style>/s.exec(output)[1];
    assert.match(css, /\.family-row\s*\{[^}]*\bdisplay:\s*flex\b/);
  });

  test('test_gallery_has_a_size_scaled_squint_toggle_for_family_and_context_icons', () => {
    const output = generateGallery();
    const controls = /<div class="controls">(.*?)<\/div>/s.exec(output)[1];
    assert.match(
      controls,
      /<label[^>]*>\s*<input\b(?=[^>]*\bid="squint")(?=[^>]*\btype="checkbox")[^>]*>\s*Squint \(blur\)\s*<\/label>/,
    );
    const css = /<style>(.*?)<\/style>/s.exec(output)[1];
    const blurSelectors = [...css.matchAll(/([^{}]+)\{[^{}]*filter:\s*blur\(var\(--squint-blur\)\)/g)].map((m) => m[1]).join(',');
    assert.ok(blurSelectors.includes('.is-squint .family-row > .family-item > svg'));
    assert.ok(blurSelectors.includes('.is-squint .context > svg'));
    const script = /<script>(.*?)<\/script>/s.exec(output)[1];
    assert.match(script, /classList\.toggle\('is-squint',\s*squint\.checked\)/);
    assert.match(script, /style\.setProperty\('--squint-blur',\s*[^;\n]*\bpx\s*\*\s*[0-9.]+/);
  });

  test('test_search_includes_bound_concepts', () => {
    data.concepts['inspect-work-status'] = 'file-check';
    const [errors, rows] = check();
    assert.deepEqual(errors, []);
    const targets = rows.map(([item]) => item).filter((item) => item.id === 'file-check');
    assert.ok(targets.every((item) => item._concepts.includes('inspect-work-status')));
    assert.ok(iconTool.gallery(rows).includes('inspect-work-status'));
  });

  test('test_duplicate_json_keys_are_rejected', () => {
    fs.writeFileSync(manifest, '{"version":1,"icons":[],"concepts":{"find":"search","find":"plus"}}');
    assert.ok(iconTool.inspect(manifest)[0][0].includes('duplicate JSON key: find'));
  });

  test('test_case_insensitive_alias_and_uppercase_orphan', () => {
    data.icons[1].aliases = ['Search'];
    fs.copyFileSync(path.join(base, 'search-16.svg'), path.join(base, 'orphan.SVG'));
    const [errors] = check();
    assert.ok(errors.some((e) => e.includes('duplicate id or alias')));
    assert.ok(errors.some((e) => e.includes('orphan.SVG')));
  });

  test('test_every_variant_is_checked_after_failure', () => {
    fs.writeFileSync(path.join(base, 'search-16.svg'), '<broken>');
    fs.unlinkSync(path.join(base, 'search-24.svg'));
    const [errors, rows] = check();
    assert.equal(errors.filter((e) => e.startsWith('search:')).length, 2);
    assert.equal(rows.length, 7);
  });

  test('test_boolean_version_and_invalid_use_sizes', () => {
    data.version = true;
    assert.ok(check()[0].length > 0);
    data.version = 1;
    data.icons[0].variants[0].use_sizes = [false, -2];
    assert.ok(check()[0].some((e) => e.includes('use_sizes')));
  });

  test('test_rectangular_viewbox_keeps_proportions', () => {
    const root = iconTool.ET.fromstring('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 12"><rect width="24" height="12"/></svg>');
    const result = iconTool.ET.fromstring(iconTool.glyph(root, 16));
    assert.equal(parseFloat(result.get('width')), 32);
    assert.equal(parseFloat(result.get('height')), 16);
  });

  test('test_cli_does_not_overwrite_output', () => {
    const dest = path.join(temp, 'review.html');
    fs.writeFileSync(dest, 'Keep this file');
    const proc = spawnTool(['gallery', manifest, '--out', dest]);
    assert.equal(proc.status, 1);
    assert.equal(JSON.parse(proc.stdout).ok, false);
    assert.equal(fs.readFileSync(dest, 'utf8'), 'Keep this file');
  });

  test('test_invalid_font_creates_no_partial_file', () => {
    const dest = path.join(temp, 'review.html');
    const proc = spawnTool(['gallery', manifest, '--font-family', '</style>', '--out', dest]);
    assert.equal(proc.status, 1);
    assert.ok(!fs.existsSync(dest));
  });
});

describe('LooseSvgTests', () => {
  let temp;
  let dest;

  beforeEach(() => {
    temp = fs.mkdtempSync(path.join(os.tmpdir(), 'icon-tool-'));
    dest = path.join(temp, 'review.html');
  });
  afterEach(() => fs.rmSync(temp, { recursive: true, force: true }));

  const write = (name, content) => {
    const p = path.join(temp, name);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content, 'utf8');
    return p;
  };
  const svg = (name) => write(name, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'
    + '<path d="M2 2 L20 20" fill="none" stroke="currentColor"/></svg>');
  const cli = (command, args, code = 0) => {
    const proc = spawnTool([command, ...args]);
    assert.equal(proc.status, code, proc.stdout + proc.stderr);
    return JSON.parse(proc.stdout);
  };
  const render = (args, code = 0) => cli('gallery', [...args, '--out', dest], code);
  const readGallery = () => fs.readFileSync(dest, 'utf8');
  const stemOf = (p) => path.parse(p).name;

  test('test_gallery_sorts_svg_files_and_skips_generated_directories', () => {
    svg('icons/z.svg');
    svg('icons/a.SVG');
    svg('icons/nested/m.svg');
    for (const name of ['.git', 'node_modules', 'dist', 'build', '.next', '__pycache__']) {
      write(`icons/${name}/bad.svg`, '<svg');
    }
    const extra = svg('extra.svg');
    assert.deepEqual(render([path.join(temp, 'icons'), extra]), { ok: true, variants: 4, errors: [] });
    const output = readGallery();
    const main = mainOf(output);
    const rows = findAllDeep(main, (n) => n.tag === 'div' && n.get('class') === 'family-row');
    assert.ok(rows.length > 0);
    for (const row of rows) {
      assert.deepEqual(row.children.map((item) => item.get('title').split(' · ')[0]), ['a', 'z', 'm', 'extra']);
    }
    assert.ok(!output.includes('class="group-label"'));
    assert.ok(!output.includes('class="family-divider"'));
    assert.ok(output.includes('<option value="24" selected>'));
  });

  test('test_gallery_groups_neighbors_and_baselines_before_targets', () => {
    const host = svg('icons/host.svg');
    svg('baseline/peer.svg');
    svg('more.svg');
    svg('icons/new.svg');
    const result = render([path.join(temp, 'icons'), '--neighbors', host, path.join(temp, 'more.svg'),
      '--baseline', path.join(temp, 'baseline'), '--neighbors', host]);
    assert.equal(result.variants, 4);
    const main = mainOf(readGallery());
    for (const theme of ['light', 'dark']) {
      const panel = section(main, theme);
      const row = childrenWithClass(panel, 'div', 'family-row')[0];
      assert.deepEqual(row.children.map((e) => e.get('class')), [...Array(3).fill('family-item'), 'family-divider', 'family-item']);
      assert.deepEqual(row.children.map((e) => e.get('data-group')), [...Array(3).fill('neighbor'), null, 'target']);
      assert.deepEqual(row.children.filter((e) => e.get('title')).map((e) => e.get('title').split(' · ')[0]),
        ['host', 'more', 'peer', 'new']);
      assert.deepEqual(findAllDeep(panel, (n) => n.tag === 'span' && n.get('class') === 'group-label').map((e) => e.text),
        ['Host', 'Host', 'Host', 'New']);
    }
  });

  test('test_gallery_includes_and_selects_size', () => {
    const source = svg('new.svg');
    render([source, '--sizes', '12,20,24', '--size', '16']);
    const select = /<select id="size">(.*?)<\/select>/s.exec(readGallery())[1];
    assert.deepEqual([...select.matchAll(/<option value="(\d+)"/g)].map((m) => m[1]), ['12', '16', '20', '24']);
    assert.ok(select.includes('<option value="16" selected>'));
  });

  test('test_gallery_selects_first_size_without_24', () => {
    render([svg('new.svg'), '--sizes', '20,16']);
    assert.ok(readGallery().includes('<option value="20" selected>'));
  });

  test('test_gallery_rejects_mixed_manifest_files', () => {
    const manifest = write('icons.json', '{}');
    const result = render([manifest, svg('new.svg')], 1);
    assert.ok(result.errors[0].toLowerCase().includes('manifest'));
    assert.ok(result.errors[0].toLowerCase().includes('mix'));
    assert.ok(!fs.existsSync(dest));
  });

  test('test_gallery_reports_invalid_svg_and_empty_directory', () => {
    const empty = path.join(temp, 'empty');
    fs.mkdirSync(empty);
    assert.ok(render([empty], 1).errors[0].includes('no SVG'));
    const bad = write('broken.svg', '<svg');
    assert.ok(render([bad, svg('valid.svg')], 1).errors[0].includes('broken.svg'));
    assert.ok(!fs.existsSync(dest));
  });

  test('test_gallery_leaves_existing_output_in_place', () => {
    const source = svg('new.svg');
    fs.writeFileSync(dest, 'Keep this file', 'utf8');
    assert.equal(render([source], 1).ok, false);
    assert.equal(readGallery(), 'Keep this file');
  });

  test('test_audit_standalone_svg', () => {
    const source = svg('icon.SVG');
    const result = cli('audit', [source]);
    assert.deepEqual(result, {
      ok: true, strict: false, use_size: null, skipped: [], errors: [], findings: [],
      inspected: [{ source, kind: 'svg', group: 'target', viewBox: [0, 0, 24, 24], stroke_widths: [1.0],
        effective_stroke_px: null, paint_mode: 'stroke' }],
    });
  });

  test('test_audit_returns_hard_errors_and_keeps_inspecting', () => {
    const invalid = {
      broken: ['<svg', 'XML'],
      doctype: ['<!DOCTYPE svg><svg viewBox="0 0 24 24"><path/></svg>', 'DTD'],
      'missing-grid': ['<svg><circle/></svg>', 'viewBox'],
      'bad-grid': ['<svg viewBox="0 0 24 NaN"><circle/></svg>', 'viewBox'],
      'zero-grid': ['<svg viewBox="0 0 24 0"><circle/></svg>', 'viewBox'],
      empty: ['<svg viewBox="0 0 24 24"><title>Empty</title></svg>', 'drawing'],
      script: ['<svg viewBox="0 0 24 24"><circle/><script/></svg>', 'script'],
      foreign: ['<svg viewBox="0 0 24 24"><circle/><foreignObject/></svg>', 'foreignObject'],
      href: ['<svg viewBox="0 0 24 24"><circle/><use href="https://example.org/i.svg"/></svg>', 'href'],
      xlink: ['<svg xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 24 24">'
        + '<circle/><use xlink:href="data:image/svg+xml,svg"/></svg>', 'href'],
      style: ['<svg viewBox="0 0 24 24"><circle style="fill:url(\'http://example.org/i.svg\')"/></svg>', 'url'],
    };
    for (const [name, [content]] of Object.entries(invalid)) write(`${name}.svg`, content);
    const valid = svg('valid.svg');
    const result = cli('audit', [temp], 1);
    assert.equal(result.ok, false);
    const errors = Object.fromEntries(result.errors.map((error) => [stemOf(error.source), error.message]));
    assert.deepEqual(sorted(Object.keys(errors)), sorted(Object.keys(invalid)));
    for (const [name, [, diagnostic]] of Object.entries(invalid)) {
      assert.ok(errors[name].includes(diagnostic), `${name}: ${errors[name]}`);
    }
    assert.deepEqual(result.inspected.map((entry) => entry.source), [valid]);
  });

  test('test_audit_hardcoded_colors_are_advisory_until_strict', () => {
    const source = write('paint.svg', '<svg viewBox="0 0 24 24">'
      + '<circle fill="#123456"/><ellipse fill="currentColor"/>'
      + '<path fill="var(--icon)" stroke="none"/><rect fill="Rebeccapurple"/>'
      + '<polygon fill="rgba(0,0,0,.6)"/><polyline fill="hsl(10,40%,20%)"/>'
      + '<line fill="TRANSPARENT" stroke="inherit"/><circle fill="context-fill"/>'
      + '</svg>');
    const normal = cli('audit', [source]);
    const strict = cli('audit', [source, '--strict'], 1);
    assert.equal(normal.ok, true);
    assert.equal(strict.strict, true);
    assert.equal(strict.ok, false);
    assert.deepEqual(normal.findings, strict.findings);
    assert.deepEqual(
      sorted(new Set(normal.findings.map((finding) => `${finding.code}|${finding.value}`))),
      sorted(['#123456', 'Rebeccapurple', 'rgba(0,0,0,.6)', 'hsl(10,40%,20%)'].map((value) => `hardcoded-color|${value}`)),
    );
  });

  test('test_audit_reports_ids_without_color_findings_for_masks_and_clips', () => {
    const cases = [
      ['mask', 'star-off-mask', 'mask',
        '<path fill="#fff" d="M0 0h24v24H0z"/><path d="M3 3l18 18" fill="none" stroke="#000" stroke-width="4"/>'],
      ['clipPath', 'star-off-clip', 'clip-path', '<path fill="white" d="M0 0h24v24H0z"/>'],
    ];
    for (const [tag, ident, attribute, shapes] of cases) {
      const source = write(`${ident}.svg`, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'
        + `<${tag} id="${ident}">${shapes}</${tag}>`
        + `<path ${attribute}="url(#${ident})" fill="currentColor" d="M2 2h20v20H2z"/>`
        + '</svg>');
      assert.deepEqual(cli('audit', [source]).findings, [{ code: 'svg-id', source, element: tag, id: ident }], tag);
    }
  });

  test('test_audit_flags_hardcoded_colors_in_symbols_and_visible_shapes', () => {
    const source = write('symbol.svg', '<svg viewBox="0 0 24 24">'
      + '<defs><symbol id="s"><path fill="#111" d="M2 2h4v4H2z"/></symbol></defs>'
      + '<path fill="#111" d="M8 8h4v4H8z"/></svg>');
    const { findings } = cli('audit', [source]);
    assert.deepEqual(findings.map((f) => [f.code, f.value]), [['hardcoded-color', '#111'], ['hardcoded-color', '#111']]);
  });

  test('test_audit_flags_only_visible_white_paint', () => {
    const source = write('white.svg', '<svg viewBox="0 0 24 24">'
      + '<path fill="#fff"/><rect fill="#ffff"/><ellipse fill="#ffffff"/>'
      + '<path fill="#ffffffff"/><circle fill="white"/><path fill="rgb(255,255,255)"/>'
      + '<path fill="rgba(255,255,255,.5)"/><path fill="hsl(0,0%,100%)"/>'
      + '<circle fill="hsla(0,0%,100%,1)"/>'
      + '<path fill="rgba(255,255,255,0)"/><circle fill="hsla(0,0%,100%,0)"/>'
      + '<g opacity="0"><rect fill="white"/></g><path fill="#fff" fill-opacity="0"/>'
      + '<path stroke="white" stroke-opacity="0"/><rect fill="white" style="opacity:0%"/>'
      + '<g fill="white" fill-opacity="0"><path/></g>'
      + '<g fill="white"><path fill="currentColor"/></g></svg>');
    const { findings } = cli('audit', [source]);
    assert.deepEqual(
      sorted(findings.filter((f) => f.code === 'opaque-white-cutout').map((f) => f.value)),
      sorted(['#fff', '#ffff', '#ffffff', '#ffffffff', 'white', 'rgb(255,255,255)',
        'rgba(255,255,255,.5)', 'hsl(0,0%,100%)', 'hsla(0,0%,100%,1)']),
    );
  });

  test('test_audit_reports_duplicate_ids_across_inline_and_standalone_svgs', () => {
    const markup = '<svg viewBox="0 0 24 24"><defs><clipPath id="clip0"><rect/></clipPath></defs><path/></svg>';
    const standalone = write('a.svg', markup);
    const component = write('b.tsx', 'export function Icon() {\n  return (\n    ' + markup + '\n  )\n}\n');
    const result = cli('audit', [standalone, component]);
    const inline = `${component}:3`;
    assert.deepEqual(result.inspected.map((entry) => entry.source), [standalone, inline]);
    assert.deepEqual(result.inspected.map((entry) => entry.kind), ['svg', 'inline']);
    const duplicate = result.findings.filter((f) => f.code === 'duplicate-svg-id');
    assert.deepEqual(duplicate.map((f) => [f.id, f.sources]), [['clip0', [standalone, inline]]]);
    const rawIds = result.findings.filter((f) => f.code === 'svg-id');
    assert.deepEqual(rawIds.map((f) => [f.id, f.source]), [['clip0', standalone], ['clip0', inline]]);
  });

  test('test_audit_normalizes_static_jsx_and_skips_dynamic_blocks', () => {
    const component = write('icon.tsx', `export const dynamic = <svg width={props.size} viewBox={props.grid}>
  <path d={props.path}/>
</svg>
export const staticIcon = (
  <svg id="icon" viewBox="0 0 32 24" fill="none" stroke="currentColor"
       className="icon" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M0 0 L10 10" fillRule="evenodd" clipRule="evenodd"
          fillOpacity="1" strokeOpacity="1"/>
  </svg>
)
export const children = <svg viewBox="0 0 24 24">{props.children}</svg>
`);
    const result = cli('audit', [component, '--use-size', '16.5']);
    assert.equal(result.use_size, 16.5);
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.skipped, [
      { source: `${component}:1`, reason: 'dynamic JSX/template expression' },
      { source: `${component}:11`, reason: 'dynamic JSX/template expression' },
    ]);
    assert.deepEqual(result.inspected, [
      { source: `${component}:5`, kind: 'inline', group: 'target', viewBox: [0, 0, 32, 24],
        stroke_widths: [2.0], effective_stroke_px: 1.375, paint_mode: 'stroke' },
    ]);
    assert.deepEqual(result.findings.map((f) => [f.code, f.id]), [['svg-id', 'icon']]);
  });

  test('test_audit_walks_supported_component_files_and_bounds_svg_blocks', () => {
    const statik = '<svg viewBox="0 0 24 24"><path/></svg>';
    const dynamic = '<svg viewBox="{{ box }}"><path/></svg>';
    const components = ['jsx', 'html', 'htm', 'vue', 'svelte']
      .map((ext) => write(`src/icon.${ext}`, `<div>Text</div>\n${statik}\n${statik}\n${dynamic}`));
    for (const name of ['.git', 'node_modules', 'dist', 'build', '.next', '__pycache__']) {
      write(`src/${name}/bad.svg`, '<svg');
    }
    write('src/ignore.js', '<svg viewBox="broken"></svg>');
    const commented = write('src/comments.html', `<!-- ${statik} -->\n${statik}`);
    const result = cli('audit', [path.join(temp, 'src')]);
    const expected = [...components.flatMap((p) => [2, 3].map((line) => `${p}:${line}`)), `${commented}:2`];
    assert.deepEqual(sorted(result.inspected.map((entry) => entry.source)), sorted(expected));
    assert.deepEqual(sorted(result.skipped.map((entry) => entry.source)), sorted(components.map((p) => `${p}:4`)));
  });

  test('test_audit_handles_nested_svgs_and_recovers_bounded_blocks_after_an_open_tag', () => {
    const source = write('icon.jsx', `<svg viewBox="0 0 24 24"><svg><path/></svg></svg>
<svg viewBox="0 0 24 24">
<svg viewBox="0 0 24 24"><path/></svg>
`);
    const result = cli('audit', [source]);
    assert.deepEqual(result.inspected.map((entry) => entry.source), [`${source}:1`, `${source}:3`]);
    assert.deepEqual(result.skipped, []);
  });

  test('test_audit_rejects_inline_scripts_even_if_they_contain_braces', () => {
    const source = write('icon.html', '<svg viewBox="0 0 24 24"><path/>'
      + '<script>function run() { return 1; }</script></svg>');
    const result = cli('audit', [source], 1);
    assert.ok(result.errors[0].message.includes('script'));
    assert.deepEqual(result.skipped, []);
  });

  test('test_audit_rejects_broken_static_inline_xml', () => {
    for (const suffix of ['html', 'tsx', 'vue', 'svelte']) {
      for (const literal of ['', '<!-- Keep {braces} here. -->', '<style>path {fill: red}</style>']) {
        const source = write(`icon.${suffix}`, `<svg>${literal}<path d="M0 0"></svg>`);
        const result = cli('audit', [source], 1);
        assert.deepEqual(result.skipped, [], `${suffix} ${literal}`);
        assert.equal(result.errors[0].source, `${source}:1`);
        assert.ok(result.errors[0].message.includes('broken SVG XML'));
      }
    }
  });

  test('test_audit_skips_dynamic_inline_expressions', () => {
    for (const [suffix, attribute] of [['tsx', 'strokeWidth={width}'], ['vue', ':stroke-width="width"']]) {
      const source = write(`icon.${suffix}`, `<svg ${attribute}><path d="M0 0" /></svg>`);
      const result = cli('audit', [source]);
      assert.deepEqual(result.errors, []);
      assert.deepEqual(result.skipped, [{ source: `${source}:1`, reason: 'dynamic JSX/template expression' }]);
    }
  });

  test('test_audit_uses_neighbors_only_for_reference_metrics', () => {
    const target = svg('target.svg');
    const host = '<svg viewBox="0 0 24 24" stroke="#000"><defs><clipPath id="clip0"><rect/></clipPath></defs>'
      + '<path d="M0 0 L24 24" fill="#fff"/><use href="https://example.org/sprite.svg#glyph"/></svg>';
    const neighbors = ['a', 'b'].map((name) => write(`neighbors/${name}.svg`, host));
    for (const flag of ['--neighbors', '--baseline']) {
      const result = cli('audit', [target, '--use-size', 16, flag, ...neighbors, '--strict']);
      assert.deepEqual(result.findings, []);
      assert.deepEqual(result.inspected.map((row) => row.group), ['neighbor', 'neighbor', 'target']);
      for (const row of result.inspected.slice(0, 2)) assert.ok(Math.abs(row.effective_stroke_px - 2 / 3) < 1e-7);
    }
  });

  test('test_audit_reports_broken_neighbor_xml', () => {
    const target = svg('target.svg');
    const neighbor = write('bad.svg', '<svg viewBox="0 0 24 24"><path></svg>');
    const result = cli('audit', [target, '--neighbors', neighbor], 1);
    assert.deepEqual(result.findings, []);
    assert.equal(result.errors[0].source, neighbor);
    assert.ok(result.errors[0].message.includes('broken SVG XML'));
  });

  test('test_audit_compares_target_strokes_at_the_requested_size', () => {
    const stroked = (name, width, height, stroke) => write(name, `<svg viewBox="0 0 ${width} ${height}" fill="none" `
      + `stroke="currentColor" stroke-width="${stroke}"><path/></svg>`);
    const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-7, `${actual} != ${expected}`);

    const host = stroked('icons/host.svg', 24, 24, 2);
    const peer = stroked('neighbors/peer.svg', 24, 24, 2);
    const small = stroked('icons/small.svg', 16, 16, 1.33);
    const heavy = stroked('icons/heavy.svg', 16, 16, 2);
    const matched = stroked('icons/matched.svg', 24, 24, 2);
    const wide = stroked('icons/wide.svg', 32, 24, 2);
    const clean = cli('audit', [small, '--use-size', 16, '--neighbors', host, peer, '--strict']);
    assert.deepEqual(clean.findings, []);
    const result = cli('audit', [path.join(temp, 'icons'), '--use-size', 16, '--neighbors', host,
      '--baseline', path.dirname(peer), '--strict'], 1);
    const bySource = new Map(result.inspected.map((entry) => [entry.source, entry]));
    assert.equal(bySource.size, result.inspected.length);
    assert.deepEqual(
      sorted(result.inspected.filter((entry) => entry.group === 'neighbor').map((entry) => entry.source)),
      sorted([host, peer]),
    );
    assert.deepEqual(bySource.get(small).viewBox, [0, 0, 16, 16]);
    near(bySource.get(small).effective_stroke_px, 1.33);
    near(bySource.get(matched).effective_stroke_px, 4 / 3);
    near(bySource.get(wide).effective_stroke_px, 4 / 3);
    assert.equal(result.findings.length, 1);
    const [finding] = result.findings;
    assert.equal(finding.code, 'stroke-weight-outlier');
    assert.equal(finding.source, heavy);
    near(finding.effective_stroke_px, 2);
    near(finding.reference_stroke_px, 4 / 3);
    near(finding.ratio, 1.5);
  });

  test('test_audit_uses_all_stroked_svgs_when_neighbor_strokes_are_unavailable', () => {
    for (const [name, stroke] of [['a', '2'], ['b', '2'], ['c', '3']]) {
      write(`target/${name}.svg`, '<svg viewBox="0 0 24 24" fill="none"><path '
        + `stroke="currentColor" stroke-width="${stroke}"/></svg>`);
    }
    const host = write('host.svg', '<svg viewBox="0 0 24 24"><circle/></svg>');
    const result = cli('audit', [path.join(temp, 'target'), '--use-size', 24, '--neighbors', host]);
    assert.deepEqual(result.findings.map((f) => [f.code, path.basename(f.source)]), [['stroke-weight-outlier', 'c.svg']]);
  });
});

// Additional cases covering the Node-specific entry points (run/main) and argument parsing.
describe('NodePortTests', () => {
  let temp;
  beforeEach(() => {
    temp = fs.mkdtempSync(path.join(os.tmpdir(), 'icon-tool-'));
  });
  afterEach(() => fs.rmSync(temp, { recursive: true, force: true }));

  test('run() returns code, stdout and stderr without exiting', () => {
    const result = iconTool.run(['check', path.join(EXAMPLES, 'icons.json')]);
    assert.equal(result.code, 0);
    assert.equal(result.stderr, '');
    assert.deepEqual(JSON.parse(result.stdout), { ok: true, variants: 9, errors: [] });
  });

  test('run() reports usage errors on stderr with code 2', () => {
    const result = iconTool.run(['audit']);
    assert.equal(result.code, 2);
    assert.match(result.stderr, /the following arguments are required: inputs/);
    assert.equal(iconTool.run([]).code, 2);
    assert.match(iconTool.run(['gallery', 'x', '--s', '1']).stderr, /ambiguous option: --s could match --sizes, --size/);
    assert.match(iconTool.run(['audit', 'x', '--use-size', '0']).stderr, /use size must be between 1 and 256/);
  });

  test('exported helpers keep their Python behaviour', () => {
    assert.deepEqual(iconTool.parseViewBox('0 0 24,24'), [0, 0, 24, 24]);
    assert.throws(() => iconTool.parseViewBox('0 0 0 16'), /viewBox needs four finite numbers/);
    assert.equal(iconTool.pyFloatRepr(24), '24.0');
    assert.equal(iconTool.pyFloatRepr(1e-5), '1e-05');
    assert.equal(iconTool.pyFloatRepr(2 / 3), '0.6666666666666666');
    assert.equal(iconTool.dumps({ viewBox: [0, 0, 24, 24], variants: 3 }, 2).includes('24.0'), true);
    assert.deepEqual(iconTool.inspectPaint(iconTool.ET.fromstring('<svg viewBox="0 0 24 24"><path fill="none" stroke="red" stroke-width="2"/></svg>'), 's'), [[2], 'stroke']);
  });

  test('audit of a missing path is reported as an error, not a crash', () => {
    const missing = path.join(temp, 'nope.svg');
    const report = iconTool.auditPaths([missing]);
    assert.equal(report.ok, false);
    assert.match(report.errors[0].message, /expected a directory or a file ending in \.htm, \.html, \.jsx, \.svelte, \.svg, \.tsx, \.vue/);
  });
});
