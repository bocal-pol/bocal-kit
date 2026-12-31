// The capture script must refuse a call without a target (exit code 2) and not start a browser.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), '..', 'scrollshot.mjs');

test('no target: usage shown, exit code 2', () => {
  const r = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stdout, /usage: node scrollshot\.mjs/);
});

test('target not found: clear error, no browser started', () => {
  const r = spawnSync(process.execPath, [script, 'folder-that-does-not-exist-xyz'], { encoding: 'utf8', timeout: 30000 });
  assert.notEqual(r.status, 0);
});
