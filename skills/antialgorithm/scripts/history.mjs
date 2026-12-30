// History of the seeds and "moves" of antialgorithm (JSONL file, 300 lines max).
// Node port of scripts/history.py (antialgorithm, MIT, mankidev). No dependency.
// Location: ANTIALGORITHM_HISTORY, else $XDG_STATE_HOME or ~/.local/state (outside the repository).
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join, resolve } from 'node:path';

const LIMIT = 300;
const LOCK_WAIT_MS = 15000;
const LOCK_STALE_MS = 10000;

export function historyPath() {
  const custom = process.env.ANTIALGORITHM_HISTORY;
  if (custom) {
    const p = resolve(custom.replace(/^~(?=$|[\\/])/, homedir()));
    return existsSync(p) && statSync(p).isDirectory() ? join(p, 'history.jsonl') : p;
  }
  const xdg = process.env.XDG_STATE_HOME ?? '';
  const base = isAbsolute(xdg) ? xdg : join(homedir(), '.local', 'state');
  return join(base, 'antialgorithm', 'history.jsonl');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function acquire(lock) {
  const deadline = Date.now() + LOCK_WAIT_MS;
  while (Date.now() < deadline) {
    try {
      closeSync(openSync(lock, 'wx'));
      return;
    } catch (e) {
      if (e.code !== 'EEXIST' && e.code !== 'EPERM' && e.code !== 'EACCES') throw e;
    }
    try {
      if (Date.now() - statSync(lock).mtimeMs > LOCK_STALE_MS) rmSync(lock, { force: true });
    } catch {}
    await sleep(20);
  }
  throw new Error(`lock ${lock} not acquired within ${LOCK_WAIT_MS / 1000} s`);
}

function readLines(path) {
  if (!existsSync(path)) return [];
  return readFileSync(path, 'utf8').replace(/^\uFEFF/, '').split('\n').map((l) => l.replace(/\r$/, '')).filter((l) => l.trim());
}

export function load(kind) {
  const out = [];
  try {
    for (const line of readLines(historyPath())) {
      try {
        const e = JSON.parse(line);
        if (e && typeof e === 'object' && !Array.isArray(e) && (!kind || e.type === kind)) out.push(e);
      } catch {}
    }
  } catch (e) {
    console.error(`cannot read the history: ${e.message}`);
  }
  return out;
}

export async function add(entry) {
  const path = historyPath();
  mkdirSync(dirname(path), { recursive: true });
  const lock = `${path}.lock`;
  await acquire(lock);
  try {
    const line = JSON.stringify({ date: new Date().toISOString().slice(0, 10), ...entry });
    const lines = [...readLines(path).slice(-(LIMIT - 1)), line];
    const tmp = `${path}.${process.pid}.tmp`;
    try {
      writeFileSync(tmp, lines.join('\n') + '\n', 'utf8');
      renameSync(tmp, path);
    } finally {
      rmSync(tmp, { force: true });
    }
  } finally {
    rmSync(lock, { force: true });
  }
}
