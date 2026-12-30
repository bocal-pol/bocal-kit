// Adapté de Jaksenc/icon-design (licence MIT, © 2026 Jaksen) — porté de Python en Node.
/**
 * Build blind judge packets and translate scores back to private assignments.
 *
 * Usage:
 *   node evals/blind.mjs pack --out <packet-dir> --key <private-key.json> [--baseline-only] <record.json>...
 *   node evals/blind.mjs unblind <private-key.json> <ratings.json>
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import * as tool from '../scripts/icon-tool.mjs';
import {
  ARMS, FAMILIES, TASKS, ValueError, checkAssets, dumps, errorText, get, gradeRun, has, isDict, isExpectedError,
  isMain, isRelativeTo, loadRun, localFile, nameOf, parseArgs, pathList, posix, readJson, readText,
  resolvePath, runKey, sortPaths, suffixOf, UsageError, validateScore, isDir, exists, casefold, escapeRegex,
} from './grade.mjs';

/** Expand a literal so that it matches in any letter case (the Python patterns use re.I). */
export const ci = (literal) => literal.replace(/[A-Za-z]/g, (letter) => `[${letter.toLowerCase()}${letter.toUpperCase()}]`);

const WORD_EDGE_BEFORE = String.raw`(?<![^\W_])`;
const WORD_EDGE_AFTER = String.raw`(?![^\W_])`;
const RUN_WORDS = ['baseline', 'rewrite', 'pre-rewrite', 'post-rewrite', 'control arm', 'treatment arm',
  'codex', 'openai', 'anthropic', 'claude', 'gemini', 'gpt'].map(ci).join('|');
const BRANCH_PREFIXES = ['refs/heads/', 'exp/', 'feat/', 'fix/', 't3/'].map(ci).join('|');

// Words and branch prefixes ignore case; hexadecimal commit ids stay lowercase (the (?-i:...) group of the Python pattern).
export const RUN_LABEL = new RegExp(
  `${WORD_EDGE_BEFORE}(?:${RUN_WORDS})(?:[-.][a-zA-Z0-9]+)*${WORD_EDGE_AFTER}`
  + `|(?<!#)${WORD_EDGE_BEFORE}[0-9a-f]{7,64}${WORD_EDGE_AFTER}`
  + String.raw`|(?:${BRANCH_PREFIXES})[\w./-]+`,
);
export const HOST_PATH = new RegExp(
  String.raw`(?:${['/Users/', '/home/', '/private/var/', '/tmp/'].map(ci).join('|')}|(?<!\w)[A-Za-z]:[\\/])[^\s\x60'\")\]>]+`,
);
const SKILL_LOCATION = new RegExp(String.raw`(?:\./)?${ci('skills/')}[\w./-]+\.${ci('md')}\b`);
const ARTIFACT_TYPES = new Set(['.css', '.html', '.json', '.js', '.md', '.svg', '.txt']);
export const SVG_GEOMETRY = { path: 'd', polygon: 'points', polyline: 'points' };
const QUOTED_ATTRIBUTE = /(?<name>[\w:.-]+)\s*=\s*(?<quote>["'])(?<value>.*?)\k<quote>|"[^"]*"|'[^']*'/dgs;
const INLINE_TAG = new RegExp(tool.INLINE_TAG_SOURCE, 'gsud');

const sub = (regex, text) => text.replace(new RegExp(regex.source, `${regex.flags.replace('g', '')}g`), '[redacted]');

function scrubText(text, run, root) {
  text = text.replaceAll(`${root}/`, '').replaceAll(String(root), '[project]');
  for (const key of ['branch', 'commit', 'model_id', 'harness']) {
    const value = get(run, key);
    if (typeof value === 'string' && value.trim()) text = text.replace(new RegExp(escapeRegex(value), 'gi'), '[redacted]');
  }
  for (const pattern of [RUN_LABEL, HOST_PATH, SKILL_LOCATION]) text = sub(pattern, text);
  return text;
}

/** Redact identity while preserving quoted geometry in inline SVG and SVG files. */
export function scrub(text, run, root) {
  const parts = [];
  let start = 0;
  for (const tag of text.matchAll(INLINE_TAG)) {
    const name = (tag.groups.tag || '').split(':').at(-1);
    const geometry = Object.hasOwn(SVG_GEOMETRY, name) ? SVG_GEOMETRY[name] : undefined;
    if (!geometry || tag.groups.close) continue;
    const from = tag.indices.groups.tag[1];
    const to = tag.index + tag[0].length;
    // QUOTED_ATTRIBUTE.finditer(text, pos, endpos): scan only the tag.
    const attributes = new RegExp(QUOTED_ATTRIBUTE.source, QUOTED_ATTRIBUTE.flags);
    const window = text.slice(0, to);
    attributes.lastIndex = from;
    for (let attribute = attributes.exec(window); attribute !== null; attribute = attributes.exec(window)) {
      if (attribute[0] === '') attributes.lastIndex += 1;
      if (attribute.groups.name === geometry) {
        const [first, last] = attribute.indices.groups.value;
        parts.push(scrubText(text.slice(start, first), run, root), text.slice(first, last));
        start = last;
      }
    }
  }
  parts.push(scrubText(text.slice(start), run, root));
  return parts.join('');
}

export function judgeOutput(run, root) {
  root = resolvePath(root);
  const task = TASKS[run.task_id];
  const [, outputs] = checkAssets(run, root, task);
  const paths = new Set(outputs.keys());
  let names = get(run, 'svg_paths', []);
  if (has(run, 'manifest_path')) names = [...names, run.manifest_path];
  for (const name of names) {
    try {
      paths.add(localFile(root, name));
    } catch (error) {
      // The grader records missing or out-of-project candidate assets.
      if (!(error instanceof ValueError)) throw error;
    }
  }
  if (has(run, 'judge_files')) for (const name of pathList(run, 'judge_files')) paths.add(localFile(root, name));
  const artifacts = [];
  for (const file of sortPaths(paths)) {
    if (!ARTIFACT_TYPES.has(casefold(suffixOf(file)))) throw new ValueError(`Judge artifacts must be text files: ${nameOf(file)}`);
    artifacts.push({
      path: scrubText(posix(path.relative(root, file)), run, root),
      content: scrub(readText(file), run, root),
    });
  }
  return { response: scrub(run.response_text, run, root), artifacts };
}

/** Return judge packets and their private answer key. */
export function buildPackets(runs, { baselineOnly = false } = {}) {
  const pairs = new Map();
  for (const [run, root] of runs) {
    gradeRun(run, root);
    const [family, task, replicate, arm] = runKey(run).items;
    const id = JSON.stringify([family, task, replicate]);
    if (!pairs.has(id)) pairs.set(id, { cell: [family, task, replicate], pair: new Map() });
    const { pair } = pairs.get(id);
    if (pair.has(arm)) throw new ValueError(`duplicate run assignment: ('${family}', '${task}', ${replicate}, '${arm}')`);
    pair.set(arm, [run, root]);
  }
  const packets = {};
  const key = {};
  const tasks = Object.keys(TASKS);
  const ordered = [...pairs.values()].sort((a, b) => {
    for (let i = 0; i < 3; i += 1) if (a.cell[i] !== b.cell[i]) return a.cell[i] < b.cell[i] ? -1 : 1;
    return 0;
  });
  for (const { cell: [family, task, replicate], pair } of ordered) {
    let arms;
    if (baselineOnly) {
      arms = ['baseline'];
    } else {
      const offset = (FAMILIES.indexOf(family) + tasks.indexOf(task) + replicate - 1) % 2;
      arms = [...ARMS.slice(offset), ...ARMS.slice(0, offset)];
    }
    if (pair.size !== arms.length || !arms.every((arm) => pair.has(arm))) {
      throw new ValueError(`Missing arm or unexpected arm for ${family}, ${task}, replicate ${replicate}`);
    }
    const packet = `packet-${crypto.createHash('sha256').update(`${family}/${task}/${replicate}/${arms.length}`).digest('hex').slice(0, 12)}`;
    packets[packet] = {
      prompt: TASKS[task].prompt,
      outputs: Object.fromEntries(arms.map((arm, i) => ['AB'[i], judgeOutput(...pair.get(arm))])),
    };
    key[packet] = Object.fromEntries(arms.map((arm, i) => ['AB'[i], {
      task_id: task, model_family: family, replicate, arm,
    }]));
  }
  return [packets, key];
}

/** Attach recorded judge scores to their corresponding assignments. */
export function unblind(key, ratings) {
  if (!isDict(key) || !isDict(ratings)) throw new ValueError('The key and ratings must be JSON objects');
  const scores = [];
  for (const [packet, rating] of Object.entries(ratings)) {
    if (!Object.hasOwn(key, packet) || !isDict(rating)) throw new ValueError(`Unknown packet or invalid rating: ${packet}`);
    const assignments = key[packet];
    const wanted = new Set(['judge_family', ...Object.keys(assignments)]);
    const actual = Object.keys(rating);
    if (actual.length !== wanted.size || !actual.every((name) => wanted.has(name))) {
      throw new ValueError(`Expected one rating per output for ${packet}`);
    }
    for (const [label, assignment] of Object.entries(assignments)) {
      const score = { ...assignment, score: rating[label], judge_family: rating.judge_family };
      validateScore(score, assignment.model_family);
      scores.push(score);
    }
  }
  return scores;
}

export function writeJson(file, data) {
  const handle = fs.openSync(file, 'wx');
  try {
    fs.writeSync(handle, `${dumps(data, 2)}\n`, null, 'utf8');
  } finally {
    fs.closeSync(handle);
  }
}

const SPEC = {
  prog: 'blind.mjs',
  description: 'Build blind judge packets and translate scores back to private assignments.',
  commands: {
    pack: {
      help: 'Create fresh judge packets and a private key',
      options: [
        { names: ['--out'], dest: 'out', required: true },
        { names: ['--key'], dest: 'key', required: true },
        { names: ['--baseline-only'], dest: 'baseline_only', flag: true },
      ],
      positionals: [{ dest: 'records', nargs: '+' }],
    },
    unblind: {
      help: 'Join judge ratings to private assignments',
      options: [],
      positionals: [{ dest: 'key' }, { dest: 'ratings' }],
    },
  },
};

export function main(argv = process.argv.slice(2)) {
  let args;
  try {
    args = parseArgs(SPEC, argv);
  } catch (error) {
    if (error instanceof UsageError) return 2;
    throw error;
  }
  if (args.help) return 0;
  try {
    if (args.command === 'unblind') {
      process.stdout.write(`${dumps(unblind(readJson(args.key), readJson(args.ratings)), 2)}\n`);
      return 0;
    }
    if (isRelativeTo(resolvePath(args.key), resolvePath(args.out))) {
      throw new ValueError('The private key must be outside the judge packet directory');
    }
    if (exists(args.key) || !isDir(path.dirname(path.resolve(args.key)))) {
      throw new ValueError('Choose a new private key path in an existing directory');
    }
    const [packets, key] = buildPackets(args.records.map(loadRun), { baselineOnly: args.baseline_only });
    try {
      fs.mkdirSync(args.out);
    } catch (error) {
      throw error.code ? Object.assign(error, { path: args.out }) : error;
    }
    for (const [name, packet] of Object.entries(packets)) writeJson(path.join(args.out, `${name}.json`), packet);
    writeJson(args.key, key);
    return 0;
  } catch (error) {
    if (!isExpectedError(error)) throw error;
    process.stderr.write(`${errorText(error)}\n`);
    return 2;
  }
}

if (isMain(import.meta.url)) process.exitCode = main();
