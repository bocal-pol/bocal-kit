import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  PHI, GOLDEN_ANGLE, buildPalette, contrast, contrastRows, hexToRgb, rgbToOklch, oklchToHex,
  neutralLightness, toCss,
} from '../golden-palette.mjs';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), '..', 'golden-palette.mjs');
const SAMPLES = ['#2563EB', '#E11D48', '#10B981', '#FFD400', '#0B1F3A', '#7C3AED'];

test('constants: φ and golden angle', () => {
  assert.ok(Math.abs(PHI - 1.6180339887) < 1e-9);
  assert.ok(Math.abs(GOLDEN_ANGLE - 137.5077640) < 1e-6);
});

test('round trip hex -> OKLCH -> hex', () => {
  for (const hex of SAMPLES) {
    assert.equal(oklchToHex(rgbToOklch(hexToRgb(hex))), hex);
  }
});

test('WCAG contrast: black/white = 21', () => {
  assert.ok(Math.abs(contrast('#000000', '#FFFFFF') - 21) < 1e-9);
});

test('neutral lightness gaps grow by a factor φ', () => {
  for (const dark of [false, true]) {
    const ls = neutralLightness(dark);
    const gaps = ls.slice(1).map((l, i) => Math.abs(l - ls[i]));
    for (let i = 1; i < gaps.length; i++) assert.ok(Math.abs(gaps[i] / gaps[i - 1] - PHI) < 1e-9);
  }
});

test('secondary and accent sit one and two golden angles from the primary, primary hue intact', () => {
  const p = buildPalette('#2563EB');
  const h = (c) => c.oklch.h;
  const src = p.source.h;
  const diff = (a, b) => ((a - b) % 360 + 360) % 360;
  assert.ok(Math.abs(diff(h(p.light.secondary), src) - GOLDEN_ANGLE) < 0.6);
  assert.ok(Math.abs(diff(h(p.light.accent), src) - 2 * GOLDEN_ANGLE % 360) < 0.6);
  assert.ok(Math.abs(diff(h(p.light.primary), src)) < 0.6 || Math.abs(diff(h(p.light.primary), src) - 360) < 0.6);
});

test('the split sums to 100 % and follows φ', () => {
  const d = buildPalette('#2563EB').distribution;
  assert.ok(Math.abs(d.neutral + d.primarySecondary + d.accent - 1) < 1e-9);
  assert.ok(Math.abs(d.neutral - 0.618) < 0.001);
});

test('all contrast pairs pass, light and dark, on varied primaries', () => {
  for (const hex of SAMPLES) {
    const failing = contrastRows(buildPalette(hex)).filter((r) => !r.pass);
    assert.deepEqual(failing, [], `${hex} : ${JSON.stringify(failing)}`);
  }
});

test('a primary that already passes is not changed in light mode', () => {
  assert.equal(buildPalette('#2563EB').light.primary.hex, '#2563EB');
});

test('CSS output: light and dark variables', () => {
  const css = toCss(buildPalette('#2563EB'));
  assert.match(css, /:root \{/);
  assert.match(css, /\[data-theme="dark"\] \{/);
  assert.match(css, /--color-primary: #2563EB;/);
});

test('CLI: Markdown output with a single argument, code 0', () => {
  const r = spawnSync(process.execPath, [SCRIPT, '#2563EB'], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Golden palette/);
});

test('CLI: invalid color = code 2 and message', () => {
  const r = spawnSync(process.execPath, [SCRIPT, 'pas-une-couleur'], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Invalid color/);
});

test('CLI: white as primary = contrast not reached, code 1', () => {
  const r = spawnSync(process.execPath, [SCRIPT, '#FFFFFF', '--format', 'json'], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Contrast not reached/);
});
