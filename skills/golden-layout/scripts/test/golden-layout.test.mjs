import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { PHI, fibonacci, spiral, goldenRect, checkRatio, typeScale, SPACING_PX, build } from '../golden-layout.mjs';

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'golden-layout.mjs');
const close = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('spacing values are Fibonacci terms', () => {
  const fib = new Set(fibonacci(20));
  for (const v of SPACING_PX) assert.ok(fib.has(v), `${v} is not Fibonacci`);
});

test('the type scale has ratio √φ', () => {
  const t = typeScale(16, 7);
  for (let i = 1; i < t.length; i++) assert.ok(Math.abs(t[i].px / t[i - 1].px - Math.sqrt(PHI)) < 0.01);
});

test('the golden rectangle has ratio φ', () => {
  const r = goldenRect(1440);
  assert.ok(Math.abs(r.width / r.height - PHI) < 0.001);
  const p = goldenRect(390, true);
  assert.ok(Math.abs(p.height / p.width - PHI) < 0.001);
});

for (const portrait of [false, true]) {
  test(`the spiral tiles the rectangle without overlap (${portrait ? 'portrait' : 'landscape'})`, () => {
    const r = goldenRect(1000, portrait);
    const sp = spiral(r.width, r.height, 10);
    const area = sp.squares.reduce((a, s) => a + s.s * s.s, 0) + sp.remainder.w * sp.remainder.h;
    close(area, r.width * r.height, 1e-3);
    for (let i = 1; i < sp.squares.length; i++) close(sp.squares[i - 1].s / sp.squares[i].s, PHI, 0.02);
    for (let i = 0; i < sp.squares.length; i++) for (let j = i + 1; j < sp.squares.length; j++) {
      const a = sp.squares[i], b = sp.squares[j];
      const overlap = a.x < b.x + b.s - 1e-6 && b.x < a.x + a.s - 1e-6 && a.y < b.y + b.s - 1e-6 && b.y < a.y + a.s - 1e-6;
      assert.ok(!overlap, `squares ${a.i} and ${b.i} overlap`);
    }
  });
  test(`arcs are continuous and the eye is inside the remainder (${portrait ? 'portrait' : 'landscape'})`, () => {
    const r = goldenRect(1000, portrait);
    const sp = spiral(r.width, r.height, 8);
    for (let i = 1; i < sp.squares.length; i++) {
      close(sp.squares[i - 1].to[0], sp.squares[i].from[0], 1e-6);
      close(sp.squares[i - 1].to[1], sp.squares[i].from[1], 1e-6);
    }
    const { x, y, w, h } = sp.remainder;
    assert.ok(sp.eye[0] >= x - 1e-6 && sp.eye[0] <= x + w + 1e-6 && sp.eye[1] >= y - 1e-6 && sp.eye[1] <= y + h + 1e-6);
  });
}

test('checkRatio accepts φ and rejects 1:1', () => {
  assert.equal(checkRatio(1618, 1000).ok, true);
  assert.equal(checkRatio(1000, 1000).ok, false);
  assert.equal(checkRatio(1000, 1618).ok, true);
});

test('CLI: outputs and exit codes', () => {
  const css = execFileSync('node', [script, '--format', 'css'], { encoding: 'utf8' });
  assert.match(css, /--space-6: 21px/);
  assert.match(css, /--split-golden: 1\.618fr 1fr/);
  assert.match(execFileSync('node', [script, '--format', 'svg', '--width', '390', '--portrait'], { encoding: 'utf8' }), /<svg/);
  assert.equal(spawnSync('node', [script, '--width', '10']).status, 2);
  assert.equal(spawnSync('node', [script, 'check', '1000', '1000']).status, 1);
  assert.equal(spawnSync('node', [script, 'check', '1618', '1000']).status, 0);
  assert.equal(JSON.parse(execFileSync('node', [script, '--format', 'json'], { encoding: 'utf8' })).phi, 1.618034);
});

test('build gives the 61.8 / 38.2 golden split', () => {
  const m = build({ width: 1440 });
  close(m.split.main + m.split.side, 100, 0.05);
});
