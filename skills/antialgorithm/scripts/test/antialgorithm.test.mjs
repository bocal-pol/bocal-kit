// Tests of the antialgorithm scripts: history isolated in a temporary folder.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const dir = mkdtempSync(join(tmpdir(), 'antialgo-'));
process.env.ANTIALGORITHM_HISTORY = join(dir, 'history.jsonl');
const seed = await import('../seed.mjs');
const moves = await import('../moves.mjs');
const history = await import('../history.mjs');

const run = async (fn, ...a) => {
  const logs = [];
  const orig = console.log;
  console.log = (...x) => logs.push(x.join(' '));
  try {
    return { code: await fn(...a), out: logs.join('\n') };
  } finally {
    console.log = orig;
  }
};

test('a visual seed has all axes and no contradiction', async () => {
  for (let i = 0; i < 50; i++) {
    const s = seed.roll('visual');
    for (const axis of ['method', 'color', 'layout', 'type', 'verb', 'scale', 'setting', 'region', 'anchor']) assert.ok(s[axis], axis);
    assert.equal(seed.clashes(s), false);
  }
});

test('a method with fixed colors imposes its own colors', () => {
  for (let i = 0; i < 100; i++) {
    const s = seed.roll('visual', { method: 'x-ray image' });
    assert.equal(s.color, "the method's own colors");
  }
});

test('kept axes that contradict each other are refused', () => {
  assert.throws(() => seed.roll('visual', { layout: 'the text is the image', type: 'only small type' }), /contradict/);
});

test('--only rerolls only the requested axis (and the color with the method)', async () => {
  const { code, out } = await run(seed.main, ['visual', '--only', 'method', '--no-log']);
  assert.equal(code, 0);
  const keys = out.split('\n').map((l) => l.split(':')[0]);
  assert.deepEqual(keys.sort(), ['color', 'method']);
});

test('--keep unknown or malformed: code 2', async () => {
  assert.equal((await run(seed.main, ['text', '--keep', 'anything=1', '--no-log'])).code, 2);
  assert.equal((await run(seed.main, ['text', '--keep', 'voice', '--no-log'])).code, 2);
});

test('--keep respects the canonical case', async () => {
  const { code, out } = await run(seed.main, ['visual', '--keep', 'method=X-RAY IMAGE', '--no-log']);
  assert.equal(code, 0);
  assert.match(out, /method: x-ray image/);
});

test('a recorded seed is avoided at the next seed', async () => {
  await seed.main(['idea']); // records
  const saved = history.load('seed').at(-1).seed;
  seed.loadRecent();
  let repeats = 0;
  for (let i = 0; i < 40; i++) if (seed.pick('verb', seed.IDEA.verb) === saved.verb) repeats++;
  assert.equal(repeats, 0);
});

test('moves: add then list, empty text refused', async () => {
  assert.equal((await run(moves.main, ['add', '  '])).code, 2);
  assert.equal((await run(moves.main, ['add', 'poster: x-ray method'])).code, 0);
  const { out } = await run(moves.main, []);
  assert.match(out, /x-ray method/);
  assert.equal((await run(moves.main, ['--last', '0'])).code, 2);
});

test('history: capped at 300 lines', async () => {
  for (let i = 0; i < 305; i++) await history.add({ type: 'move', move: `m${i}` });
  const rows = history.load('move');
  assert.ok(rows.length <= 300);
  assert.equal(rows.at(-1).move, 'm304');
});

test('cleanup', () => rmSync(dir, { recursive: true, force: true }));
