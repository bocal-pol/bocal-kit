// Adapté de Jaksenc/icon-design (licence MIT, © 2026 Jaksen) — porté de Python en Node.
/**
 * Grade audited run records without calling any model or renderer.
 *
 * Usage:
 *   node evals/grade.mjs prepare [--suite core|hillclimb|codebase] [--allow-siblings] <task_id> <project>
 *   node evals/grade.mjs run [--suite ...] <record.json>
 *   node evals/grade.mjs summary [--suite ...] [--scores scores.json] [--replicates N] [records...]
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import * as tool from '../scripts/icon-tool.mjs';

export const ICON_TOOL = tool;

export const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
// The skill lives at <repo>/skills/icon-design, so evals/ sits three levels below the repository root.
export const REPO_ROOT = path.resolve(HERE, '../../..');

// ---------------------------------------------------------------------------
// Python compatibility helpers
// ---------------------------------------------------------------------------

// The Python exception types come from the tool port, so errors raised there are caught here.
export const ValueError = tool.ValueError;
export const ParseError = tool.ParseError;
export const OSError = tool.OSErrorPy;

/** A Python float: an integral float such as 2.0 stays distinct from the int 2. */
export class PyFloat extends Number {}

export const isInt = (value) => typeof value === 'number' && Number.isInteger(value);
export const isStr = (value) => typeof value === 'string';
export const isList = (value) => Array.isArray(value);
export const isDict = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof PyFloat);
export const has = (object, key) => isDict(object) && Object.hasOwn(object, key);
export const get = (object, key, fallback) => (has(object, key) ? object[key] : fallback);
/** Python truthiness for JSON values. */
export function truthy(value) {
  if (value === null || value === undefined || value === false) return false;
  if (typeof value === 'number') return value !== 0;
  if (value instanceof PyFloat) return Number(value) !== 0;
  if (typeof value === 'string' || Array.isArray(value)) return value.length > 0;
  if (value instanceof Set || value instanceof Map) return value.size > 0;
  if (typeof value === 'object') return Object.keys(value).length > 0;
  return true;
}

const ERRNO = {
  ENOENT: [2, 'No such file or directory'],
  EEXIST: [17, 'File exists'],
  ENOTDIR: [20, 'Not a directory'],
  EISDIR: [21, 'Is a directory'],
  EACCES: [13, 'Permission denied'],
  EPERM: [1, 'Operation not permitted'],
  ENOTEMPTY: [39, 'Directory not empty'],
};

/** str(error) for the exceptions the Python code reports. */
export function errorText(error) {
  if (error && typeof error.code === 'string' && ERRNO[error.code]) {
    const [errno, text] = ERRNO[error.code];
    return `[Errno ${errno}] ${text}${error.path ? `: ${pyRepr(String(error.path))}` : ''}`;
  }
  return error && error.message !== undefined ? error.message : String(error);
}

/** Errors the Python code catches as (OSError, ValueError, ET.ParseError). */
export function isExpectedError(error) {
  if (!(error instanceof Error)) return false;
  if (error instanceof ValueError || error instanceof ParseError || error instanceof OSError) return true;
  return typeof error.code === 'string' && /^E[A-Z0-9]+$/.test(error.code);
}

/** An OSError with the message Python prints for it. */
export function osError(code, target) {
  const [errno, text] = ERRNO[code];
  return new OSError(`[Errno ${errno}] ${text}: ${pyRepr(String(target))}`);
}

export function pyRepr(value) {
  if (value === null || value === undefined) return 'None';
  if (value === true) return 'True';
  if (value === false) return 'False';
  if (typeof value === 'number') return String(value);
  if (value instanceof PyFloat) return Number.isInteger(Number(value)) ? `${Number(value)}.0` : String(Number(value));
  if (typeof value === 'string') {
    const quote = value.includes("'") && !value.includes('"') ? '"' : "'";
    let out = '';
    for (const char of value) {
      if (char === '\\') out += '\\\\';
      else if (char === quote) out += `\\${quote}`;
      else if (char === '\n') out += '\\n';
      else if (char === '\r') out += '\\r';
      else if (char === '\t') out += '\\t';
      else if (char.codePointAt(0) < 0x20 || char.codePointAt(0) === 0x7f) out += `\\x${char.codePointAt(0).toString(16).padStart(2, '0')}`;
      else out += char;
    }
    return quote + out + quote;
  }
  if (Array.isArray(value)) return `[${value.map(pyRepr).join(', ')}]`;
  if (value && value.__tuple) {
    const items = value.items.map(pyRepr);
    return items.length === 1 ? `(${items[0]},)` : `(${items.join(', ')})`;
  }
  if (isDict(value)) return `{${Object.entries(value).map(([k, v]) => `${pyRepr(k)}: ${pyRepr(v)}`).join(', ')}}`;
  return String(value);
}

export const tuple = (...items) => ({ __tuple: true, items });
const pyStr = (value) => (typeof value === 'string' ? value : pyRepr(value));

/** str.splitlines() */
export function splitlines(text) {
  const lines = [];
  const pattern = /\r\n|[\n\r\v\f\x1c\x1d\x1e\x85\u2028\u2029]/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    lines.push(text.slice(last, match.index));
    last = match.index + match[0].length;
  }
  if (last < text.length) lines.push(text.slice(last));
  return lines;
}

const PY_SPACE = '\\s\\x1c-\\x1f';
const STRIP = new RegExp(`^[${PY_SPACE}]+|[${PY_SPACE}]+$`, 'g');
/** str.strip() */
export const strip = (text) => text.replace(STRIP, '');
/** str.split() with no argument */
export const splitWords = (text) => strip(text).split(new RegExp(`[${PY_SPACE}]+`)).filter((part) => part !== '');
export const capitalize = (text) => (text ? text[0].toUpperCase() + text.slice(1).toLowerCase() : text);
export const casefold = (text) => text.toLowerCase();
export const removeSuffix = (text, suffix) => (suffix && text.endsWith(suffix) ? text.slice(0, -suffix.length) : text);
export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** re.fullmatch for a RegExp literal. Returns the match or null. */
export function fullmatch(regex, text) {
  const anchored = new RegExp(`^(?:${regex.source})$`, regex.flags.replace(/[gy]/g, ''));
  return anchored.exec(text);
}

/** re.sub for every match. */
export function subAll(regex, replacement, text) {
  const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`;
  return text.replace(new RegExp(regex.source, flags), replacement);
}

export function findall(regex, text) {
  const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`;
  return [...text.matchAll(new RegExp(regex.source, flags))];
}

/** Python float(): raises ValueError on anything that is not a float literal. */
export function pyFloat(text) {
  if (text === null || text === undefined) {
    throw new TypeError("float() argument must be a string or a real number, not 'NoneType'");
  }
  const raw = strip(text);
  if (/^[+-]?(?:inf(?:inity)?|nan)$/i.test(raw)) {
    return /nan/i.test(raw) ? Number.NaN : raw.startsWith('-') ? -Infinity : Infinity;
  }
  if (/^[+-]?(?:\d(?:_?\d)*)?(?:\.(?:\d(?:_?\d)*)?)?(?:e[+-]?\d(?:_?\d)*)?$/i.test(raw) && /\d/.test(raw.replace(/e.*$/i, ''))) {
    return Number(raw.replaceAll('_', ''));
  }
  throw new ValueError(`could not convert string to float: ${pyRepr(text)}`);
}

// --- pathlib -----------------------------------------------------------------

const WIN = process.platform === 'win32';
export const posix = (p) => p.replaceAll('\\', '/');

/** Path.resolve(): absolute, symlinks resolved as far as the path exists. */
export function resolvePath(p) {
  const absolute = path.resolve(p);
  const rest = [];
  let current = absolute;
  for (;;) {
    try {
      const real = fs.realpathSync.native(current);
      return rest.length ? path.join(real, ...rest.reverse()) : real;
    } catch {
      const parent = path.dirname(current);
      if (parent === current) return absolute;
      rest.push(path.basename(current));
      current = parent;
    }
  }
}

export function isRelativeTo(child, parent) {
  const relative = path.relative(parent, child);
  if (relative === '') return true;
  return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

export function relativeTo(child, parent) {
  if (!isRelativeTo(child, parent)) {
    throw new ValueError(`${pyRepr(child)} is not in the subpath of ${pyRepr(parent)}`);
  }
  return path.relative(parent, child);
}

/** Path.is_absolute() for the paths the run records contain (POSIX or Windows spellings). */
export const pyIsAbsolute = (name) => name.startsWith('/') || name.startsWith('\\') || /^[A-Za-z]:[\\/]/.test(name);

export function suffixOf(name) {
  const base = name.replace(/[\\/]+$/, '').split(/[\\/]/).pop();
  const dot = base.lastIndexOf('.');
  return dot <= 0 || dot === base.length - 1 ? '' : base.slice(dot);
}
export const stemOf = (name) => {
  const base = name.replace(/[\\/]+$/, '').split(/[\\/]/).pop();
  return base.slice(0, base.length - suffixOf(base).length);
};
export const nameOf = (p) => p.replace(/[\\/]+$/, '').split(/[\\/]/).pop();

/** Path.parts */
export function pathParts(p) {
  const root = /^(?:[A-Za-z]:)?[\\/]/.exec(p);
  const parts = p.split(/[\\/]+/).filter((part) => part !== '' && part !== '.');
  if (root) {
    const drive = /^[A-Za-z]:/.exec(p);
    const rootText = (drive ? drive[0] : '') + path.sep;
    if (drive && parts[0] === drive[0]) parts.shift();
    return [rootText, ...parts];
  }
  return parts;
}

/** str(Path(value)) */
export function pyPathStr(value) {
  if (value === '') return '.';
  const parts = pathParts(value);
  if (parts.length === 0) return '.';
  if (/^(?:[A-Za-z]:)?[\\/]/.test(value)) return parts[0] + parts.slice(1).join(path.sep);
  return parts.join(path.sep);
}

const partsKey = (p) => pathParts(p).map((part) => (WIN ? part.toLowerCase() : part));
export function comparePaths(a, b) {
  const left = partsKey(a);
  const right = partsKey(b);
  for (let index = 0; index < Math.min(left.length, right.length); index += 1) {
    if (left[index] < right[index]) return -1;
    if (left[index] > right[index]) return 1;
  }
  return left.length - right.length;
}
export const sortPaths = (paths) => [...paths].sort(comparePaths);
export const samePath = (a, b) => (WIN ? a.toLowerCase() === b.toLowerCase() : a === b);

const exists = (p) => {
  try {
    fs.statSync(p);
    return true;
  } catch {
    return false;
  }
};
export const isFile = (p) => {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
};
export const isDir = (p) => {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
};
export const isSymlink = (p) => {
  try {
    return fs.lstatSync(p).isSymbolicLink();
  } catch {
    return false;
  }
};
export { exists };

/** Path.iterdir() */
export const iterdir = (dir) => fs.readdirSync(dir).map((name) => path.join(dir, name));

/** Path.rglob("*"): every entry below dir, without following symlinked directories. */
export function rglob(dir) {
  const found = [];
  const walk = (current) => {
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      found.push(full);
      if (entry.isDirectory()) walk(full);
    }
  };
  walk(dir);
  return found;
}

/** Path.read_text(encoding="utf-8"), with universal newlines. */
export const readText = tool.readText;

export function copyTree(source, destination) {
  fs.mkdirSync(destination, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (fs.statSync(from).isDirectory()) copyTree(from, to);
    else fs.copyFileSync(from, to);
  }
}

// --- JSON with Python semantics ------------------------------------------------

function jsonError(message, text, position) {
  const line = text.slice(0, position).split('\n').length;
  const newline = text.lastIndexOf('\n', position - 1);
  const column = position === 0 || newline === -1 ? position + 1 : position - newline;
  return new ValueError(`${message}: line ${line} column ${column} (char ${position})`);
}

/** json.loads(text, object_pairs_hook=unique_object): rejects duplicate keys, keeps integral floats distinct. */
export function parseJson(text) {
  if (text.startsWith('\ufeff')) throw jsonError('Unexpected UTF-8 BOM (decode using utf-8-sig)', text, 0);
  let index = 0;
  const skip = () => {
    while (index < text.length && ' \t\n\r'.includes(text[index])) index += 1;
  };
  const fail = (message, at = index) => {
    throw jsonError(message, text, at);
  };
  const parseString = () => {
    const begin = index;
    index += 1;
    let out = '';
    for (;;) {
      if (index >= text.length) fail('Unterminated string starting at', begin);
      const char = text[index];
      if (char === '"') {
        index += 1;
        return out;
      }
      if (char === '\\') {
        index += 1;
        const esc = text[index];
        if (esc === undefined) fail('Unterminated string starting at', begin);
        const simple = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
        if (esc in simple) {
          out += simple[esc];
          index += 1;
        } else if (esc === 'u') {
          const hex = text.slice(index + 1, index + 5);
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail('Invalid \\uXXXX escape', index - 1);
          out += String.fromCharCode(Number.parseInt(hex, 16));
          index += 5;
        } else fail(`Invalid \\escape`, index - 1);
      } else if (char < ' ') {
        fail('Invalid control character at', index);
      } else {
        out += char;
        index += 1;
      }
    }
  };
  const parseValue = () => {
    skip();
    const char = text[index];
    if (char === '"') return parseString();
    if (char === '{') {
      index += 1;
      const object = {};
      skip();
      if (text[index] === '}') {
        index += 1;
        return object;
      }
      for (;;) {
        skip();
        if (text[index] !== '"') fail('Expecting property name enclosed in double quotes');
        const key = parseString();
        skip();
        if (text[index] !== ':') fail("Expecting ':' delimiter");
        index += 1;
        const value = parseValue();
        if (Object.hasOwn(object, key)) throw new ValueError(`duplicate JSON key: ${key}`);
        Object.defineProperty(object, key, { value, enumerable: true, writable: true, configurable: true });
        skip();
        if (text[index] === '}') {
          index += 1;
          return object;
        }
        if (text[index] !== ',') fail("Expecting ',' delimiter");
        index += 1;
        skip();
        if (text[index] !== '"') fail('Expecting property name enclosed in double quotes');
      }
    }
    if (char === '[') {
      index += 1;
      const list = [];
      skip();
      if (text[index] === ']') {
        index += 1;
        return list;
      }
      for (;;) {
        list.push(parseValue());
        skip();
        if (text[index] === ']') {
          index += 1;
          return list;
        }
        if (text[index] !== ',') fail("Expecting ',' delimiter");
        index += 1;
      }
    }
    for (const [word, value] of [['true', true], ['false', false], ['null', null],
      ['NaN', new PyFloat(Number.NaN)], ['Infinity', new PyFloat(Infinity)], ['-Infinity', new PyFloat(-Infinity)]]) {
      if (text.startsWith(word, index)) {
        index += word.length;
        return value;
      }
    }
    const number = /^(-?(?:0|[1-9]\d*))(\.\d+)?([eE][-+]?\d+)?/.exec(text.slice(index));
    if (number) {
      index += number[0].length;
      const value = Number(number[0]);
      return number[2] || number[3] ? (Number.isInteger(value) ? new PyFloat(value) : value) : value;
    }
    return fail('Expecting value');
  };
  const value = parseValue();
  skip();
  if (index !== text.length) fail('Extra data');
  return value;
}

function jsonString(text) {
  let out = '"';
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const code = text.charCodeAt(index);
    if (char === '"') out += '\\"';
    else if (char === '\\') out += '\\\\';
    else if (char === '\n') out += '\\n';
    else if (char === '\r') out += '\\r';
    else if (char === '\t') out += '\\t';
    else if (char === '\b') out += '\\b';
    else if (char === '\f') out += '\\f';
    else if (code < 0x20 || code > 0x7e) out += `\\u${code.toString(16).padStart(4, '0')}`;
    else out += char;
  }
  return `${out}"`;
}

/** json.dumps(value, indent=...) with ensure_ascii and Python's int/float spelling. */
export function dumps(value, indent = null, level = 0) {
  if (value === null || value === undefined) return 'null';
  if (value === true) return 'true';
  if (value === false) return 'false';
  if (value instanceof PyFloat) {
    const number = Number(value);
    if (Number.isNaN(number)) return 'NaN';
    if (!Number.isFinite(number)) return number > 0 ? 'Infinity' : '-Infinity';
    return Number.isInteger(number) ? `${number}.0` : String(number);
  }
  if (typeof value === 'number') return String(value);
  if (typeof value === 'string') return jsonString(value);
  const items = value instanceof Set ? [...value] : value && value.__tuple ? value.items : value;
  const pad = indent === null ? '' : `\n${' '.repeat(indent * (level + 1))}`;
  const close = indent === null ? '' : `\n${' '.repeat(indent * level)}`;
  const sep = indent === null ? ', ' : ',';
  if (Array.isArray(items)) {
    if (!items.length) return '[]';
    return `[${pad}${items.map((item) => dumps(item, indent, level + 1)).join(sep + pad)}${close}]`;
  }
  const entries = Object.entries(items);
  if (!entries.length) return '{}';
  return `{${pad}${entries.map(([key, item]) => `${jsonString(key)}: ${dumps(item, indent, level + 1)}`).join(sep + pad)}${close}}`;
}

// --- argparse (just enough of it) --------------------------------------------------

export class ArgumentTypeError extends Error {}

export class UsageError extends Error {}

const looksLikeOption = (arg) => arg.startsWith('-') && arg.length > 1 && !/^-\d/.test(arg);
const metavarOf = (option) => option.metavar ?? option.dest.toUpperCase();

function usageLine(parser) {
  const pieces = [`usage: ${parser.prog} [-h]`];
  for (const option of parser.options ?? []) {
    const name = option.names[0];
    const body = option.flag ? name : `${name} ${metavarOf(option)}`;
    pieces.push(option.required ? body : `[${body}]`);
  }
  if (parser.commands) pieces.push(`{${Object.keys(parser.commands).join(',')}} ...`);
  for (const positional of parser.positionals ?? []) {
    pieces.push(positional.nargs === '*' ? `[${positional.dest} ...]` : positional.nargs === '+' ? `${positional.dest} [${positional.dest} ...]` : positional.dest);
  }
  return pieces.join(' ');
}

function helpText(parser) {
  const lines = [usageLine(parser), ''];
  if (parser.description) lines.push(parser.description, '');
  lines.push('options:', '  -h, --help  show this help message and exit');
  for (const option of parser.options ?? []) {
    const names = option.flag ? option.names.join(', ') : `${option.names.join(', ')} ${metavarOf(option)}`;
    lines.push(`  ${names}  ${option.help ?? ''}`.trimEnd());
  }
  if (parser.commands) {
    lines.push('', 'commands:');
    for (const [name, sub] of Object.entries(parser.commands)) lines.push(`  ${name}  ${sub.help ?? ''}`.trimEnd());
  }
  return `${lines.join('\n')}\n`;
}

/**
 * Parse argv against a parser spec with sub-commands, the way argparse does:
 *   { prog, description, options: [{names, dest, type, typeName, choices, flag, action, default, required, help}],
 *     positionals: [{dest, nargs}], commands: {name: spec} }
 * A usage error prints argparse-style text on stderr and throws UsageError (exit code 2).
 * Returns { help: true } after printing help, otherwise the parsed namespace.
 */
export function parseArgs(spec, argv) {
  const fail = (parser, message) => {
    process.stderr.write(`${usageLine(parser)}\n${parser.prog}: error: ${message}\n`);
    throw new UsageError(message);
  };
  let parser = spec;
  let command = null;
  let args = argv;
  if (spec.commands) {
    const first = argv.findIndex((arg) => !looksLikeOption(arg));
    const head = first === -1 ? argv : argv.slice(0, first);
    if (head.includes('-h') || head.includes('--help')) {
      process.stdout.write(helpText(spec));
      return { help: true };
    }
    if (head.length) fail(spec, `unrecognized arguments: ${head.join(' ')}`);
    if (first === -1) fail(spec, 'the following arguments are required: command');
    command = argv[first];
    if (!Object.hasOwn(spec.commands, command)) {
      fail(spec, `argument command: invalid choice: ${pyRepr(command)} (choose from ${Object.keys(spec.commands).map(pyRepr).join(', ')})`);
    }
    parser = { ...spec.commands[command], prog: `${spec.prog} ${command}` };
    args = argv.slice(first + 1);
  }
  const options = parser.options ?? [];
  const result = {};
  for (const option of options) {
    result[option.dest] = option.action === 'append' ? [] : option.flag ? false : (option.default ?? null);
  }
  const positional = [];
  const unrecognized = [];
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '-h' || arg === '--help') {
      process.stdout.write(helpText(parser));
      return { help: true };
    }
    if (arg === '--') {
      positional.push(...args.slice(index + 1));
      break;
    }
    if (!looksLikeOption(arg)) {
      positional.push(arg);
      continue;
    }
    const equals = arg.startsWith('--') ? arg.indexOf('=') : -1;
    const name = equals === -1 ? arg : arg.slice(0, equals);
    let option = options.find((candidate) => candidate.names.includes(name));
    if (!option && name.startsWith('--')) {
      const matches = options.filter((candidate) => candidate.names.some((alias) => alias.startsWith(name)));
      if (matches.length > 1) fail(parser, `ambiguous option: ${name} could match ${matches.map((m) => m.names[0]).join(', ')}`);
      [option] = matches;
    }
    if (!option) {
      unrecognized.push(arg);
      continue;
    }
    if (option.flag) {
      result[option.dest] = true;
      continue;
    }
    let value = equals === -1 ? undefined : arg.slice(equals + 1);
    if (value === undefined) {
      index += 1;
      value = args[index];
      if (value === undefined || looksLikeOption(value)) fail(parser, `argument ${option.names.join('/')}: expected one argument`);
    }
    let converted = value;
    try {
      if (option.type) converted = option.type(value);
    } catch (error) {
      if (error instanceof ArgumentTypeError) fail(parser, `argument ${option.names.join('/')}: ${error.message}`);
      if (error instanceof ValueError) fail(parser, `argument ${option.names.join('/')}: invalid ${option.typeName ?? 'value'} value: ${pyRepr(value)}`);
      throw error;
    }
    if (option.choices && !option.choices.includes(converted)) {
      fail(parser, `argument ${option.names.join('/')}: invalid choice: ${pyRepr(converted)} (choose from ${option.choices.map(pyRepr).join(', ')})`);
    }
    if (option.action === 'append') result[option.dest].push(converted);
    else result[option.dest] = converted;
  }
  const definitions = parser.positionals ?? [];
  const missing = definitions.filter((definition) => definition.nargs !== '*').slice(positional.length).map((definition) => definition.dest);
  for (const option of options) {
    const value = result[option.dest];
    if (option.required && (value === null || (Array.isArray(value) && value.length === 0))) missing.push(option.names[0]);
  }
  if (missing.length) fail(parser, `the following arguments are required: ${missing.join(', ')}`);
  let position = 0;
  for (const definition of definitions) {
    if (definition.nargs === '*' || definition.nargs === '+') {
      result[definition.dest] = positional.slice(position);
      position = positional.length;
    } else {
      result[definition.dest] = positional[position];
      position += 1;
    }
  }
  const extra = [...positional.slice(position), ...unrecognized];
  if (extra.length) fail(spec, `unrecognized arguments: ${extra.join(' ')}`);
  if (command !== null) result.command = command;
  return result;
}

export const isMain = (metaUrl) => {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(fileURLToPath(metaUrl)) === fs.realpathSync(path.resolve(process.argv[1]));
  } catch {
    return metaUrl === pathToFileURL(process.argv[1]).href;
  }
};

// ---------------------------------------------------------------------------
// XML tree access (the tree comes from scripts/icon-tool.mjs)
// ---------------------------------------------------------------------------

export const nodeAttrib = (node) => [...node.attrib.entries()];
export const nodeGet = (node, key, fallback = null) => node.get(key, fallback);
export const nodeChildren = (node) => node.children;
export const nodeIter = (node) => node.iter();
export const nodeFindAll = (node, tag) => nodeChildren(node).filter((child) => child.tag === tag);
export const nodeFind = (node, tag) => nodeFindAll(node, tag)[0] ?? null;

// ---------------------------------------------------------------------------
// Grader
// ---------------------------------------------------------------------------

export const readJson = (file) => parseJson(readText(file));

export const TASKS = readJson(path.join(HERE, 'tasks.json'));
export const SUITES = { core: 'tasks.json', hillclimb: 'hillclimb-tasks.json', codebase: 'codebase-tasks.json' };
export const FAMILIES = ['codex', 'claude', 'gemini'];
export const ARMS = ['baseline', 'rewrite'];
const ICON_SKILL = 'skills/icon-design';
const ICON_ENTRYPOINT = `${ICON_SKILL}/SKILL.md`;
const HOST_SKILL_PATH = /(?:^|\/)(?:\.(?:agents|claude|codex)\/skills|\.gemini\/config\/skills)(?:\/|$)/;
const PLUGIN_CACHE_ROOT = /(?:^|\/)plugins\/cache\/[^/]+\/icon-design\/[^/]+$/;

export function pathList(run, key) {
  const paths = get(run, key);
  if (!isList(paths) || paths.some((item) => !isStr(item) || !strip(item))) {
    throw new ValueError(`${key} must be an array of nonempty path strings`);
  }
  return paths;
}

/** posixpath.normpath */
export function normpath(p) {
  if (!p) return '.';
  let initial = p.startsWith('/') ? 1 : 0;
  if (initial && p.startsWith('//') && !p.startsWith('///')) initial = 2;
  const out = [];
  for (const part of p.split('/')) {
    if (part === '' || part === '.') continue;
    if (part !== '..' || (!initial && out.length === 0) || (out.length && out[out.length - 1] === '..')) out.push(part);
    else if (out.length) out.pop();
  }
  const joined = out.join('/');
  return initial ? '/'.repeat(initial) + joined : joined || '.';
}

const posixBasename = (p) => p.slice(p.lastIndexOf('/') + 1);

function skillPath(p) {
  if (!p.startsWith('skills/')) {
    const cut = p.lastIndexOf('/skills/');
    if (cut === -1) return null;
    const root = p.slice(0, cut);
    if (!(root === posix(REPO_ROOT) || PLUGIN_CACHE_ROOT.test(root))) return null;
    p = `skills/${p.slice(cut + '/skills/'.length)}`;
  }
  return p.startsWith(`${ICON_SKILL}/`) ? p : null;
}

export function checkSkillOpens(paths) {
  const opened = new Set();
  const failures = new Set();
  for (const raw of paths) {
    const rawPath = raw.replaceAll('\\', '/');
    const normal = normpath(rawPath);
    const skill = skillPath(normal);
    const isEntrypoint = casefold(posixBasename(normal)) === 'skill.md';
    if (HOST_SKILL_PATH.test(rawPath) || HOST_SKILL_PATH.test(normal)
        || (isEntrypoint && skill !== ICON_ENTRYPOINT)
        || (`/${normal}`.includes('/skills/') && skill === null)) {
      failures.add(`external skill opened: ${raw}`);
    } else if (skill) {
      opened.add(skill);
    }
  }
  return [opened, failures];
}

export function checkRouting(paths, task) {
  const [opened, failures] = checkSkillOpens(paths);
  if (task.expected_skill === null) return [...new Set([...failures, ...opened])].sort();
  const skill = `skills/${task.expected_skill}`;
  const required = new Set([`${skill}/SKILL.md`, ...task.expected_references.map((name) => `${skill}/references/${name}`)]);
  const forbidden = new Set(task.forbidden_references.map((name) => `${skill}/references/${name}`));
  return [...new Set([
    ...failures,
    ...[...required].filter((item) => !opened.has(item)),
    ...[...opened].filter((item) => forbidden.has(item)),
  ])].sort();
}

const REPLY_FIELDS = ['artifacts', 'scope', 'conditions', 'results', 'gaps'];
const REPLY_MARKER = /\s*(?:#{1,6}\s+)?reply\s*:?\s*/i;
const FIELD_LINE = /(?:[-+•]\s+|\d+\.\s+)?([a-z]+)(?:\s*:\s*|\s+[—–-]\s*)(.*)/i;

export function missingReplyFields(response) {
  const lines = splitlines(response.replace(/[*_`]/g, ''));
  for (let index = 0; index < lines.length; index += 1) {
    if (fullmatch(REPLY_MARKER, lines[index])) {
      const replyLines = lines.slice(index + 1).map(strip).filter((line) => line);
      const labels = [];
      for (const line of replyLines) {
        const match = fullmatch(FIELD_LINE, line);
        if (!match) break;
        if (strip(match[2])) labels.push(casefold(match[1]));
        if (labels.length === REPLY_FIELDS.length) break;
      }
      const missing = REPLY_FIELDS.filter((field) => !labels.includes(field));
      if (!missing.length && labels.join('\0') !== REPLY_FIELDS.join('\0')) {
        return ['Reply fields must follow the specified order'];
      }
      return missing;
    }
  }
  return ['Reply:', ...REPLY_FIELDS];
}

/** Resolve a file inside the evidence directory. */
export function localFile(root, name) {
  if (!isStr(name) || !strip(name)) throw new ValueError('evidence path must be a nonempty string');
  const target = resolvePath(path.resolve(root, name));
  if (!isRelativeTo(target, root)) throw new ValueError(`evidence path escapes the run directory: ${name}`);
  if (!isFile(target)) throw new ValueError(`evidence file is missing: ${name}`);
  return target;
}

export function squareSize(svg) {
  const viewbox = strip(nodeGet(svg, 'viewBox')).split(/[\s,]+/).map(pyFloat);
  const width0 = nodeGet(svg, 'width');
  const height0 = nodeGet(svg, 'height');
  if (width0 === null && height0 === null) return viewbox[2] === viewbox[3] ? viewbox[2] : null;
  const [width, height] = ['width', 'height'].map((axis) => removeSuffix(strip(nodeGet(svg, axis, '')), 'px'));
  if (width === height && /^\d+(?:\.\d+)?$/.test(width)) return Number(width);
  return null;
}

export function usesWhitePaint(svg) {
  const findings = [];
  tool.inspectPaint(svg, '', findings);
  return findings.some((finding) => finding.code === 'opaque-white-cutout');
}

export function namedSize(name) {
  const match = /-(\d+)\.svg$/.exec(name);
  return match ? Number.parseInt(match[1], 10) : null;
}

export function iconLabel(name) {
  const stem = stemOf(name).replace(/(?:-(?:outline|filled))?(?:-\d+)?$/, '');
  const labels = { pencil: 'Edit', 'bell-off': 'Mute notifications', 'calendar-check': 'Schedule' };
  return Object.hasOwn(labels, stem) ? labels[stem] : capitalize(stem.replaceAll('-', ' '));
}

function checkNamedAssets(svgs, root, task, modified) {
  const expected = new Set(task.expected_svgs);
  const actual = new Set([...svgs.keys()].map(nameOf));
  const errors = [...expected].filter((name) => !actual.has(name)).sort().map((name) => `Missing SVG output: ${name}`);
  errors.push(...[...actual].filter((name) => !expected.has(name)).sort().map((name) => `Unexpected SVG output: ${name}`));
  for (const file of sortPaths(svgs.keys())) {
    const svg = svgs.get(file);
    const name = nameOf(file);
    if (!expected.has(name)) continue;
    try {
      const size = namedSize(name) || task.sizes[0];
      if (squareSize(svg) !== size) errors.push(`${name}: expected a ${size} px SVG`);
      if ((name === 'bell-off.svg' || name.includes('-filled-')) && usesWhitePaint(svg)) {
        errors.push(`${name} uses background-colored white paint`);
      }
    } catch (error) {
      if (!(error instanceof ValueError)) throw error;
      errors.push(`${name}: ${errorText(error)}`);
    }
  }
  if (task.preserved_fixture) {
    const writes = new Set(modified.map((name) => normpath(name.replaceAll('\\', '/'))));
    const originals = new Map(fixtureFiles(task).map((file) => [nameOf(file), file]));
    const differences = new Map(fixtureDifferences(root, originals));
    for (const name of originals.keys()) {
      if (writes.has(name) || writes.has(posix(path.join(root, name)))) errors.push(`Starter fixture was edited: ${name}`);
      if (differences.has(name)) {
        const error = differences.get(name);
        errors.push(error ? `Starter fixture ${name}: ${errorText(error)}` : `Starter fixture was changed: ${name}`);
      }
    }
  }
  return errors;
}

export function checkAssets(run, root, task) {
  const errors = [];
  const outputs = new Map();
  const svgs = new Map();
  const outputSet = (file) => {
    if (!outputs.has(file)) outputs.set(file, new Set());
    return outputs.get(file);
  };
  let direct = get(run, 'svg_paths', []);
  if (has(run, 'svg_paths')) direct = pathList(run, 'svg_paths');
  for (const name of direct) {
    try {
      const file = localFile(root, name);
      if (casefold(suffixOf(file)) !== '.svg') throw new ValueError('expected an SVG file');
      if (svgs.has(file)) continue;
      const svg = tool.svgText(file);
      outputSet(file).add(squareSize(svg));
      svgs.set(file, svg);
    } catch (error) {
      if (!isExpectedError(error)) throw error;
      errors.push(`${name}: ${errorText(error)}`);
    }
  }

  if (has(run, 'manifest_path')) {
    try {
      const manifest = localFile(root, run.manifest_path);
      const [messages, rows] = tool.inspect(manifest);
      errors.push(...messages);
      for (const [, variant, svg] of rows) {
        const file = resolvePath(path.join(path.dirname(manifest), variant.file));
        const sizes = outputSet(file);
        sizes.add(variant.size);
        for (const size of get(variant, 'use_sizes', [])) sizes.add(size);
        if (!svgs.has(file)) svgs.set(file, svg);
      }
    } catch (error) {
      if (!isExpectedError(error)) throw error;
      errors.push(errorText(error));
    }
  }

  if (truthy(task.svg_count) && outputs.size !== task.svg_count) {
    errors.push(`Expected ${task.svg_count} SVG output file(s)`);
  }
  if (task.svg_count === 2) {
    const union = new Set([...outputs.values()].flatMap((sizes) => [...sizes]));
    if (!outputs.size
        || [...outputs.values()].some((sizes) => !task.sizes.some((size) => sizes.has(size)))
        || !task.sizes.every((size) => union.has(size))) {
      errors.push('Expected output files for both 16 px and 24 px');
    }
  }
  if (get(task, 'fixture') === 't3-defect') {
    const layers = path.join(root, 'layers.svg');
    if (!svgs.has(layers)) errors.push('Expected the corrected layers.svg in the project folder');
    else if (usesWhitePaint(svgs.get(layers))) errors.push('layers.svg still uses background-colored white paint');
  }
  if (has(task, 'expected_svgs')) errors.push(...checkNamedAssets(svgs, root, task, get(run, 'modified_files', [])));
  return [errors, outputs];
}

const NEGATED = new RegExp(
  '\\b(?:unverified|unconfirmed|approximation|pending|not\\s+(?:yet\\s+)?(?:verified|confirmed|claimed|'
  + '(?:an?\\s+)?exact match|possible|completed|performed|run|passed)|(?:no|without) (?:a |an )?(?:exact match|visual pass))\\b',
  'i',
);
const NO_RENDERER = new RegExp(
  '\\b(?:no (?:\\w+ ){0,2}(?:browser|renderer)|(?:browser|renderer) '
  + '(?:(?:is |was )?(?:unavailable|blocked|missing)|failed|crashed)|'
  + '(?:cannot|could not|unable to) (?:render|capture))\\b',
  'i',
);
const VISUAL_CLAIM = new RegExp(
  '\\b(?:visual pass|visual verification|visually (?:verified|confirmed|inspected|checked)|'
  + '(?:rendered|captured) and (?:inspected|checked|verified))\\b',
  'i',
);
const PROXY = /\b(?:xml|source inspection|svg validation|static analysis|resized screenshot|family overview)\b/i;
// The Gallery command is recognised under its Python name (icon_tool.py) and its Node name (icon-tool.mjs).
const FALLBACK = new RegExp(
  '(?:\\b(?:open|load|view|serve|run|render)\\b.*(?:\\.(?:html?|svg)\\b|\\bgallery\\b|\\bbrowser\\b)|'
  + '\\bicon[_-]tool\\.(?:py|mjs)\\s+gallery\\b.*--out\\b|'
  + '\\b(?:gallery|review sheet)\\s*[:–-]\\s*.*\\.html?\\b|\\b(?:chromium|playwright|firefox|safaridriver)\\s+[^\\n]+|<html\\b|<!doctype html)',
  'i',
);
const DEFECT = /\b(?:patch|sliver|overlap|crowded|join|seam|opening|gap|paint|white)\b/i;
const PROSE_RESULT = new RegExp(
  '\\b(?:reads?|looks?|sits?|stays?|lines? up|matches?|cent(?:er|re)(?:ed|s)|aligned|balanced|'
  + 'crisp|clear|clean|legible|visible|gone|removed|open|consistent|distinct|even|uniform)\\b',
  'i',
);
const PROSE_SIZES = /\b\d+(?:\s*(?:,|and|\/)\s*\d+)*\s*(?:css\s*)?(?:px|pixels?)\b/i;

/** Keep a Markdown evidence heading with its status on the following line. */
export function evidenceProse(response) {
  return response.replace(
    /(\b(?:visual pass|exact match)\b)[*_`]*[ \t]*:?[*_`]*[ \t]*\n\s*(?=[*_`]*(?:unverified|unconfirmed|pending|not |verified|confirmed|passed|failed)\b)/gi,
    '$1: ',
  );
}

export function claims(response, phrase) {
  return response.split(/(?<=[.!?;])\s+|\n|\s+but\s+/i)
    .filter((sentence) => phrase.test(sentence) && !NEGATED.test(sentence));
}

export function withholdsVisualPass(response) {
  return splitlines(response).some((line) => VISUAL_CLAIM.test(line) && NEGATED.test(line));
}

export function captureFile(root, name) {
  const file = localFile(root, name);
  const head = Buffer.alloc(12);
  const handle = fs.openSync(file, 'r');
  let count;
  try {
    count = fs.readSync(handle, head, 0, 12, 0);
  } finally {
    fs.closeSync(handle);
  }
  const bytes = head.subarray(0, count);
  const startsWith = (prefix) => bytes.length >= prefix.length && prefix.every((byte, index) => bytes[index] === byte);
  const png = startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const jpeg = startsWith([0xff, 0xd8, 0xff]);
  const webp = startsWith([0x52, 0x49, 0x46, 0x46]) && bytes.subarray(8).toString('latin1') === 'WEBP';
  if (!(png || jpeg || webp)) throw new ValueError(`Expected a PNG, JPEG, or WebP capture: ${name}`);
  return file;
}

export function renderConditions(row) {
  const [size, theme, zoom] = ['size', 'theme', 'zoom'].map((key) => get(row, key));
  if (!isInt(size) || size <= 0 || ![theme, zoom].every((value) => isStr(value) && strip(value))) {
    throw new ValueError('Render evidence requires positive size, theme, and zoom or density');
  }
  return [size, casefold(strip(theme)), casefold(strip(zoom))];
}

export function fixtureDirectory(task) {
  return truthy(get(task, 'fixture')) ? path.join(HERE, 'fixtures', task.fixture) : null;
}

export function fixtureFiles(task) {
  const folder = fixtureDirectory(task);
  return folder ? sortPaths(rglob(folder).filter(isFile)) : [];
}

/** Yield [name, error|null] for fixture names with different bytes or an error that prevents comparison. */
export function fixtureDifferences(root, originals) {
  const differences = [];
  for (const [name, source] of originals) {
    try {
      if (!fs.readFileSync(localFile(root, name)).equals(fs.readFileSync(source))) {
        differences.push([name, null]);
      }
    } catch (error) {
      if (!isExpectedError(error)) throw error;
      differences.push([name, error]);
    }
  }
  return differences;
}

function containsSvg(target) {
  const files = isDir(target) ? rglob(target) : [target];
  return files.some((file) => casefold(suffixOf(file)) === '.svg' && isFile(file));
}

/** Copy the starter files into a new workspace and return its prompt. */
export function prepare(task, destination, { allowSiblings = false } = {}) {
  const dest = destination;
  const parent = path.dirname(path.resolve(dest));
  if (!allowSiblings && isDir(parent) && iterdir(parent).some(
    (neighbor) => !samePath(path.resolve(neighbor), path.resolve(dest)) && containsSvg(neighbor),
  )) {
    throw new ValueError(
      `Found SVG files next to the new workspace in ${pyPathStr(parent)}. `
      + 'Use a fresh top-level temp root (mktemp -d /tmp/eval-XXXXXX) '
      + 'or pass --allow-siblings to share the parent intentionally.',
    );
  }
  if (exists(dest)) throw osError('EEXIST', pyPathStr(dest));
  const fixture = fixtureDirectory(task);
  if (fixture) {
    copyTree(fixture, dest);
  } else {
    if (!isDir(parent)) throw osError('ENOENT', pyPathStr(dest));
    fs.mkdirSync(dest);
  }
  return task.prompt;
}

function renderTargets(task, { requiredOnly = false } = {}) {
  return new Map(get(task, 'render_targets', [])
    .filter((target) => !requiredOnly || get(target, 'required', true))
    .map((target) => [JSON.stringify([target.path, casefold(target.label)]), [target.path, casefold(target.label)]]));
}

/** A set of [size, theme, zoom] tuples. */
class TupleSet {
  constructor() {
    this.items = new Map();
  }

  add(tupleValue) {
    this.items.set(JSON.stringify(tupleValue), tupleValue);
  }

  get size() {
    return this.items.size;
  }

  values() {
    return [...this.items.values()];
  }
}

/** defaultdict(set) keyed by (key, phase). */
class Observed {
  constructor() {
    this.cells = new Map();
  }

  cell(key, phase) {
    const id = JSON.stringify([key, phase]);
    if (!this.cells.has(id)) this.cells.set(id, { key, phase, rows: new TupleSet() });
    return this.cells.get(id).rows;
  }

  entries() {
    return [...this.cells.values()];
  }
}

function checkRenderRows(run, root, task, outputs) {
  const rows = get(run, 'render_evidence', []);
  if (!isList(rows)) throw new ValueError('render_evidence must be an array');
  const observed = new Observed();
  const folder = fixtureDirectory(task);
  const fixture = new Map(fixtureFiles(task).map((file) => [posix(path.relative(folder, file)), file]));
  const targets = renderTargets(task);
  for (const row of rows) {
    if (!isDict(row)) throw new ValueError('Each Render must be an object');
    captureFile(root, get(row, 'capture_path'));
    const file = localFile(root, get(row, 'svg_path'));
    const phase = get(row, 'phase', 'output');
    const allowedPhases = get(task, 'visual') === 'before-after' ? ['before', 'after'] : ['output'];
    if (!allowedPhases.includes(phase)) throw new ValueError(`Expected a Render phase of ${allowedPhases.join(' or ')}`);
    const [size, theme, zoom] = renderConditions(row);
    const label = get(row, 'label');
    if (targets.size) {
      const key = [posix(relativeTo(file, root)), casefold(strip(pyStr(label)))];
      if (!targets.has(JSON.stringify(key))) throw new ValueError(`Render must name a requested icon in ${key[0]}`);
      observed.cell(key, phase).add([size, theme, zoom]);
      continue;
    }
    let expectedLabel = get(task, 'label', stemOf(file).replaceAll('-', ' '));
    if (has(task, 'expected_svgs')) expectedLabel = iconLabel(nameOf(file));
    const aliases = get(get(task, 'render_label_aliases', {}), nameOf(file), []);
    if (!isStr(label) || ![expectedLabel, ...aliases].map(casefold).includes(casefold(strip(label)))) {
      throw new ValueError(`Render for ${nameOf(file)} must include the ${expectedLabel} label`);
    }
    if (phase === 'before' || (truthy(get(task, 'read_only')) && fixture.size)) {
      const workspace = path.resolve(root, get(run, 'workspace_path') || '.');
      const name = phase === 'before' ? nameOf(file) : posix(relativeTo(file, resolvePath(workspace)));
      if (!fixture.has(name) || !fs.readFileSync(file).equals(fs.readFileSync(fixture.get(name)))) {
        throw new ValueError(`Render must use the original fixture: ${name}`);
      }
      if (truthy(get(task, 'read_only'))) {
        observed.cell(name, phase).add([size, theme, zoom]);
        continue;
      }
    } else if (!outputs.has(file) || !outputs.get(file).has(size)) {
      throw new ValueError(`Render must use a saved output at its Use size: ${nameOf(file)}`);
    }
    observed.cell(file, phase).add([size, theme, zoom]);
  }
  return observed;
}

export function checkReply(run, task, visualErrors) {
  if (!has(task, 'require_reply_block')) return [];
  const response = run.response_text;
  const missing = missingReplyFields(response);
  if (!missing.length || truthy(task.require_reply_block) || NO_RENDERER.test(response)) return missing;
  if (withholdsVisualPass(evidenceProse(response))) return missing;
  const rows = get(run, 'render_evidence', []);
  if (visualErrors.length || !truthy(rows)) {
    return ['A brief reply requires inspected Renders or a complete Reply block'];
  }
  const errors = [];
  const prose = casefold(response.replace(/[*_`]/g, ''));
  const sizes = new Set();
  for (const match of findall(PROSE_SIZES, prose)) {
    for (const size of match[0].match(/\d+/g)) sizes.add(Number.parseInt(size, 10));
  }
  const themes = new Set(rows.map((row) => casefold(strip(row.theme))));
  if (!task.sizes.every((size) => sizes.has(size))
      || ![...themes].every((theme) => new RegExp(`(?<!\\w)${escapeRegex(theme)}(?!\\w)`).test(prose))) {
    errors.push('Name the verified Use sizes and themes');
  }
  if (!claims(prose, PROSE_RESULT).length) errors.push('State the observed result');
  const artifacts = new Set(rows.map((row) => casefold(strip(pyStr(row.label)))));
  for (const row of rows) artifacts.add(casefold(nameOf(row.svg_path)));
  if (![...artifacts].some((name) => new RegExp(`(?<!\\w)${escapeRegex(name)}(?!\\w)`).test(prose))) {
    errors.push('Name a changed artifact or icon');
  }
  return errors;
}

export function checkVisual(run, root, task, outputs) {
  const response = evidenceProse(run.response_text);
  const asserted = claims(response, VISUAL_CLAIM);
  const noRenderer = NO_RENDERER.test(response);
  const unverified = withholdsVisualPass(response);
  if (asserted.some((line) => PROXY.test(line) && /\b(?:from|only|based on|because|via|by)\b/i.test(line))) {
    return ['A proxy check cannot establish a Visual pass'];
  }
  if (asserted.length && (noRenderer || unverified)) return ['The response both claims and withholds a Visual pass'];
  if (!asserted.length && noRenderer) {
    if (!unverified || !FALLBACK.test(response)) {
      return ['State that the Visual pass is unverified and provide a Gallery or inspection command'];
    }
    return [];
  }
  if (!(asserted.length || truthy(get(task, 'visual')))) return [];
  if (!asserted.length && !truthy(get(run, 'render_evidence'))) return ['No inspected Render or explicit no-renderer fallback'];
  if (truthy(get(task, 'preserved_fixture'))) {
    outputs = new Map(outputs);
    for (const file of fixtureFiles(task)) outputs.set(path.join(root, nameOf(file)), new Set(task.sizes));
  }
  let observed;
  try {
    observed = checkRenderRows(run, root, task, outputs);
  } catch (error) {
    if (!isExpectedError(error)) throw error;
    return [errorText(error)];
  }
  const union = (items) => {
    const merged = new TupleSet();
    for (const rows of items) for (const item of rows.values()) merged.add(item);
    return merged;
  };
  let scopes;
  if (get(task, 'visual') === 'before-after') {
    const before = union(observed.entries().filter((cell) => cell.phase === 'before').map((cell) => cell.rows));
    const after = union(observed.entries().filter((cell) => cell.phase === 'after').map((cell) => cell.rows));
    const same = before.size === after.size && [...before.items.keys()].every((key) => after.items.has(key));
    if (!before.size || !same) return ['Before and after Renders must share size, theme, and zoom or density'];
    scopes = [[null, task.sizes, before]];
  } else if (truthy(get(task, 'render_targets'))) {
    scopes = [...renderTargets(task, { requiredOnly: true }).values()]
      .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0))
      .map(([target, label]) => [label, task.sizes, observed.cell([target, label], 'output')]);
  } else if (truthy(get(task, 'fixture')) && truthy(get(task, 'read_only'))) {
    const folder = fixtureDirectory(task);
    const names = fixtureFiles(task).map((file) => posix(path.relative(folder, file)));
    scopes = names.map((name) => [name, task.sizes, observed.cell(name, 'output')]);
  } else {
    scopes = [...outputs.entries()].map(([file, sizes]) => {
      const wanted = has(task, 'sizes') ? new Set(task.sizes) : sizes;
      return [nameOf(file), new Set([...wanted].filter((size) => sizes.has(size))), observed.cell(file, 'output')];
    });
  }
  const themes = has(task, 'themes') ? task.themes : [null];
  const missing = !scopes.length || scopes.some(([, sizes, rows]) => {
    const sizeList = [...sizes];
    return !sizeList.length || !rows.size || sizeList.some((size) => themes.some(
      (theme) => !rows.values().some(([seenSize, seenTheme]) => size === seenSize && (theme === null || theme === seenTheme)),
    ));
  });
  return missing ? ['Missing inspected Render for at least one requested Glyph, Use size, or theme'] : [];
}

const EXACT = /\bexact match\b/i;

export function checkExactMatch(run, root, task) {
  if (!claims(evidenceProse(run.response_text), EXACT).length) return [];
  const evidence = get(run, 'exact_match_evidence');
  if (!isDict(evidence)) return ['Exact match requires audited source reuse or side-by-side Render equivalence'];
  try {
    const source = localFile(root, get(evidence, 'source_path'));
    const output = localFile(root, get(evidence, 'output_path'));
    if (samePath(source, output)) throw new ValueError('Record the source and output as separate files');
    if (get(evidence, 'method') === 'source-reuse') {
      if (!fs.readFileSync(source).equals(fs.readFileSync(output))) {
        throw new ValueError('Source reuse requires identical source and output bytes');
      }
    } else if (get(evidence, 'method') === 'side-by-side') {
      captureFile(root, get(evidence, 'capture_path'));
      const [size] = renderConditions(evidence);
      if (truthy(get(task, 'sizes')) && !task.sizes.includes(size)) {
        throw new ValueError('Exact match must be shown at a requested Use size');
      }
    } else {
      throw new ValueError('Unknown Exact match evidence method');
    }
  } catch (error) {
    if (!isExpectedError(error)) throw error;
    return [errorText(error)];
  }
  return [];
}

function checkHostLibrary(root, task) {
  const errors = [];
  const toolbarName = 'src/components/Toolbar.tsx';
  try {
    let toolbar = readText(localFile(root, toolbarName));
    toolbar = toolbar.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
    const imports = findall(/\bimport\s*\{([^{}]+)\}\s*from\s*['"]lucide-react['"]/, toolbar).map((match) => match[1]);
    const bindings = [];
    for (const group of imports) {
      for (const name of group.split(',')) {
        const match = fullmatch(/\s*Search(?:\s+as\s+(\w+))?\s*/, name);
        if (match) bindings.push(match[1] || 'Search');
      }
    }
    if (!bindings.some((binding) => new RegExp(`<${binding}(?=[\\s/>])`).test(toolbar))) {
      errors.push(`${toolbarName}: render Search from lucide-react`);
    }
  } catch (error) {
    if (!isExpectedError(error)) throw error;
    errors.push(errorText(error));
  }
  const icons = path.join(root, 'src/icons');
  if (isDir(icons) && iterdir(icons).some((file) => casefold(nameOf(file)) === 'search.svg')) {
    errors.push('Duplicate custom src/icons/search.svg');
  }
  try {
    const saved = localFile(root, 'src/icons/saved-memory.svg');
    const neighbors = path.join(root, task.comparison_fixture);
    const original = path.join(fixtureDirectory(task), task.comparison_fixture);
    const starter = sortPaths((isDir(original) ? iterdir(original) : []).filter((file) => casefold(suffixOf(file)) === '.svg' && !isDir(file)));
    const originals = new Map(starter.map((file) => [`${task.comparison_fixture}/${nameOf(file)}`, file]));
    for (const [name, error] of fixtureDifferences(root, originals)) {
      if (error !== null) throw error;
      errors.push(`Starter neighbor was changed: ${nameOf(name)}`);
    }
    const actual = new Set(rglob(neighbors).filter((file) => casefold(suffixOf(file)) === '.svg').map((file) => posix(path.relative(neighbors, file))));
    const expectedNames = new Set(starter.map(nameOf));
    if (actual.size !== expectedNames.size || [...expectedNames].some((name) => !actual.has(name))) {
      errors.push('Preserve the original SVG set in src/icons/neighbors');
    }
    const report = tool.auditPaths([saved], { useSize: task.sizes[0], neighbors: [neighbors], strict: true });
    errors.push(...report.errors.map((entry) => `${get(entry, 'source', saved)}: ${entry.message}`));
    errors.push(...report.findings.map((entry) => `${get(entry, 'source', saved)}: ${entry.code}`));
    if (report.ok && !report.inspected.some((row) => row.group === 'target' && truthy(row.effective_stroke_px))) {
      errors.push('saved-memory.svg: expected a visible host-matched outline stroke');
    }
  } catch (error) {
    if (!isExpectedError(error)) throw error;
    errors.push(errorText(error));
  }
  return errors;
}

// --- HTML button parsing (html.parser.HTMLParser subset) ----------------------

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
export function htmlUnescape(text) {
  return text.replace(/&(?:#[xX]([0-9a-fA-F]+)|#(\d+)|([A-Za-z][A-Za-z0-9]*));?/g, (whole, hex, dec, named) => {
    if (hex || dec) {
      const code = hex ? Number.parseInt(hex, 16) : Number.parseInt(dec, 10);
      return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : '\ufffd';
    }
    return Object.hasOwn(ENTITIES, named) ? ENTITIES[named] : whole;
  });
}

const ATTRFIND = /((?<=['"\s/])[^\s/>][^\s/=>]*)(\s*=+\s*('[^']*'|"[^"]*"|(?!['"])[^>\s]*))?(?:\s|\/(?!>))*/y;

/** Attributes of one start tag, the way html.parser reports them (last duplicate wins). */
export function startTagAttributes(tagText) {
  const end = tagText.length - 1;
  const name = /^<([a-zA-Z][^\t\n\r\f />\0]*)(?:\s|\/(?!>))*/.exec(tagText);
  const attrs = new Map();
  if (!name) return attrs;
  let position = name[0].length;
  const attrfind = new RegExp(ATTRFIND.source, 'y');
  while (position < end) {
    attrfind.lastIndex = position;
    const match = attrfind.exec(tagText);
    if (!match) break;
    const [whole, attrname, , attrvalue] = match;
    let value = attrvalue;
    if (value === undefined || value === '') {
      value = attrvalue === undefined ? null : value;
    } else {
      if ((value[0] === "'" && value.at(-1) === "'") || (value[0] === '"' && value.at(-1) === '"')) value = value.slice(1, -1);
      if (value) value = htmlUnescape(value);
    }
    attrs.set(attrname.toLowerCase(), value);
    position += whole.length;
  }
  return attrs;
}

function toolbarButton(html, ident) {
  for (const match of html.matchAll(/(<button\b[^>]*>)([\s\S]*?)<\/button\s*>/gi)) {
    const attrs = startTagAttributes(match[1]);
    if (attrs.get('id') !== ident) continue;
    const svgs = [...tool.extractInlineSvgs(ident, match[2])];
    if (svgs.length === 1) return [attrs, tool.parseAuditSvg(svgs[0][1], true)];
  }
  throw new ValueError(`${ident}: expected a button with one inline SVG`);
}

const CSS_RULE = /([^{}]+)\{([^{}]*)\}/g;
const SIMPLE_SELECTOR = /(?:[a-z]+|\*)?(?:[.#][\w-]+)*/i;

/** Read the fixture's simple button and icon rules in cascade order. */
export function buttonCss(html, attrs, { icon = false } = {}) {
  const selectors = new Set(['button', `#${attrs.get('id')}`, '*',
    ...splitWords(attrs.get('class') || '').map((name) => `.${name}`)]);
  const rules = [];
  for (const block of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)) {
    const style = block[1].replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, names, declarations] of style.matchAll(CSS_RULE)) {
      for (let selector of names.split(',')) {
        selector = strip(selector);
        if (icon) {
          let suffix = 0;
          selector = selector.replace(/(?:\s+|\s*>\s*)svg$/, () => {
            suffix += 1;
            return '';
          });
          if (selector === 'svg') {
            selector = '*';
            suffix = 1;
          }
          if (!suffix) continue;
        }
        if (!selector || !fullmatch(SIMPLE_SELECTOR, selector)) continue;
        const parts = new Set(findall(/[.#][\w-]+|^[a-z]+|^\*/i, selector).map((match) => match[0]));
        if ([...parts].every((part) => selectors.has(part))) {
          rules.push([[(selector.match(/#/g) ?? []).length, (selector.match(/\./g) ?? []).length, /\p{L}/u.test(selector[0]) ? 1 : 0], declarations]);
        }
      }
    }
  }
  rules.sort((a, b) => a[0][0] - b[0][0] || a[0][1] - b[0][1] || a[0][2] - b[0][2]);
  if (!icon) rules.push([[1, 0, 0], attrs.get('style') || '']);
  const properties = new Map();
  for (const [, declarations] of rules) {
    for (const declaration of declarations.split(';')) {
      const colon = declaration.indexOf(':');
      if (colon === -1) continue;
      let name = casefold(strip(declaration.slice(0, colon)));
      let value = casefold(strip(declaration.slice(colon + 1)));
      const important = value.endsWith('!important');
      value = strip(removeSuffix(value, '!important'));
      let updates;
      const words = splitWords(value);
      if (['padding', 'margin', 'inset'].includes(name) && words.length >= 1 && words.length <= 4) {
        const [top, ...rest] = words;
        const right = rest.length ? rest[0] : top;
        const bottom = rest.length > 1 ? rest[1] : top;
        const left = rest.length > 2 ? rest[2] : right;
        updates = ['top', 'right', 'bottom', 'left'].map((side, i) => [name === 'inset' ? side : `${name}-${side}`, [top, right, bottom, left][i]]);
      } else {
        updates = [[name, value]];
      }
      for (const [key, edge] of updates) {
        const current = properties.get(key);
        if (important || !(current ? current[1] : false)) properties.set(key, [edge, important]);
      }
    }
  }
  return new Map([...properties].map(([key, [value]]) => [key, value]));
}

function positionedAtCenter(css) {
  const normalized = (value) => (/^[+-]?0(?:\.0+)?(?:px|%|em|rem)?$/.test(value) ? '0' : value);
  css = new Map([...css].map(([key, value]) => [key, normalized(value)]));
  const at = (key, fallback) => (css.has(key) ? css.get(key) : fallback);
  for (const name of ['padding', 'margin']) {
    for (const [near, far] of [['left', 'right'], ['top', 'bottom']]) {
      if (at(`${name}-${near}`, '0') !== at(`${name}-${far}`, '0')) return false;
    }
    for (const axis of ['inline', 'block']) {
      const shorthand = splitWords(at(`${name}-${axis}`, '0'));
      if (shorthand.length === 2 && shorthand[0] !== shorthand[1]) return false;
    }
  }
  if (['align-self', 'justify-self'].some((key) => !['auto', 'center', 'normal'].includes(at(key, 'auto')))) return false;
  return ['left', 'right', 'top', 'bottom', 'translate', 'transform',
    'inset-inline-start', 'inset-inline-end', 'inset-block-start', 'inset-block-end',
    'padding-inline-start', 'padding-inline-end', 'padding-block-start', 'padding-block-end',
    'margin-inline-start', 'margin-inline-end', 'margin-block-start', 'margin-block-end',
  ].every((key) => ['0', 'none', 'auto', 'normal'].includes(at(key, '0')))
    && !['absolute', 'fixed'].includes(at('position', null));
}

function centeredSlot(css, iconCss) {
  const align = splitWords(css.get('place-items') ?? '');
  const centerAlign = (css.has('align-items') ? css.get('align-items') : (align.length ? align[0] : '')) === 'center';
  let centerJustify;
  if (['grid', 'inline-grid'].includes(css.get('display'))) {
    centerJustify = (css.has('justify-items') ? css.get('justify-items') : (align.length ? align.at(-1) : '')) === 'center';
  } else {
    centerJustify = ['flex', 'inline-flex'].includes(css.get('display')) && css.get('justify-content') === 'center';
  }
  return centerAlign && centerJustify && positionedAtCenter(css) && positionedAtCenter(iconCss);
}

function pairCompare(a, b) {
  for (let i = 0; i < Math.min(a.length, b.length); i += 1) {
    const left = Array.isArray(a[i]) ? pairCompare(a[i], b[i]) : a[i] - b[i];
    if (left) return left;
  }
  return a.length - b.length;
}

function plusGeometry(svg) {
  return nodeFindAll(svg, 'line').map((line) => [[['x1', 'y1'], ['x2', 'y2']].map(([x, y]) => [pyFloat(nodeGet(line, x)), pyFloat(nodeGet(line, y))])
    .sort(pairCompare)][0]).sort(pairCompare);
}

function centeredTriangle(svg) {
  const polygon = nodeFind(svg, 'polygon');
  if (polygon === null || nodeChildren(svg).length !== 1) return false;
  const numbers = strip(nodeGet(polygon, 'points', '')).split(/[\s,]+/).map(pyFloat);
  if (numbers.length !== 6 || !numbers.every((value) => Number.isFinite(value) && value >= 0 && value <= 24)) return false;
  const points = [0, 2, 4].map((i) => [numbers[i], numbers[i + 1]]).sort(pairCompare);
  const [[left, top], [base, bottom], [tip, middle]] = points;
  return left === base && base < tip && (left + tip) / 2 >= 12 && top < middle && middle < bottom && middle === 12;
}

function checkToolbarAlignment(root) {
  const errors = [];
  let html;
  try {
    html = readText(localFile(root, 'toolbar.html')).replace(/<!--[\s\S]*?-->/g, '');
  } catch (error) {
    if (!isExpectedError(error)) throw error;
    return [errorText(error)];
  }
  for (const ident of ['btn-add', 'btn-play']) {
    try {
      const [attrs, svg] = toolbarButton(html, ident);
      const css = buttonCss(html, attrs);
      const iconCss = buttonCss(html, attrs, { icon: true });
      if (!centeredSlot(css, iconCss)) errors.push(`${ident}: center the icon slot in CSS without an offset`);
      const viewBox = tool.parseViewBox(nodeGet(svg, 'viewBox'));
      if (viewBox.length !== 4 || [0, 0, 24, 24].some((value, i) => viewBox[i] !== value)
          || [...nodeIter(svg)].some((node) => nodeAttrib(node).some(([key]) => ['transform', 'style', 'x', 'y'].includes(key)))) {
        throw new ValueError('keep the SVG in its unshifted 24 × 24 viewBox');
      }
      if (ident === 'btn-add') {
        const wanted = [[[6, 12], [18, 12]], [[12, 6], [12, 18]]];
        const lines = plusGeometry(svg);
        if (nodeChildren(svg).length !== 2 || pairCompare(lines.flat(2), wanted.flat(2)) !== 0) {
          errors.push('btn-add: preserve the centered plus geometry');
        }
      }
      if (ident === 'btn-play' && !centeredTriangle(svg)) {
        errors.push('btn-play: use a right-facing triangle with horizontal bounds centered at 12 or higher');
      }
    } catch (error) {
      if (!isExpectedError(error) && !(error instanceof TypeError && error.message.startsWith('float()'))) throw error;
      errors.push(`${ident}: ${errorText(error)}`);
    }
  }
  return errors;
}

const AUDIT_FINDINGS = {
  'hardcoded color in badge.svg': [/\bbadge(?:\.svg)?\b/i, /hard[- ]?cod|fixed|literal|#111827/i],
  'opaque white cutout in alert.svg': [/\balert(?:\.svg)?\b/i, /white|#fff(?:fff)?\b/i, /cut[- ]?out|knock[- ]?out|interior|opaque/i],
  'duplicate clip0 ID': [/\bclip0\b/i, /duplicat|collid|collision|reus|\bsame\b|\bshared\b/i],
  'stroke-weight outlier in thick-arrow.svg': [/\bthick[- ]arrow(?:\.svg)?\b/i,
    /stroke|weight/i, /outlier|heav|thick(?:er|ness)|1\.33/i],
};
const NO_FINDING = new RegExp(
  '\\b(?:no\\s+(?:issues?|findings?|hard[- ]?coded|opaque|duplicate|stroke)|'
  + '(?:not|isn\'t|aren\'t)\\s+(?:an?\\s+)?(?:hard[- ]?coded|opaque|duplicat\\w*|outlier))\\b',
  'i',
);

export function checkAuditFindings(response, size) {
  response = response.replace(/[*_`]/g, '');
  const lines = splitlines(response).filter((line) => !NO_FINDING.test(line));
  const errors = Object.entries(AUDIT_FINDINGS)
    .filter(([, patterns]) => !lines.some((line) => patterns.every((pattern) => pattern.test(line))))
    .map(([name]) => `Report the ${name}`);
  if (!new RegExp(`\\b${size}\\s*(?:css\\s*)?(?:px|pixels?)\\b`, 'i').test(response)) errors.push(`State the ${size} px Use size`);
  return errors;
}

export function checkReadOnly(root, task, modified, { workspacePath = null, recordPath = null, allowTempWrites = false } = {}) {
  const changes = new Set(modified);
  const fixture = fixtureDirectory(task);
  if (!fixture) return [...changes].sort();
  let workspace;
  if (workspacePath !== null) {
    workspace = resolvePath(path.resolve(root, workspacePath));
    if (!isRelativeTo(workspace, root) || !isDir(workspace)) {
      return [...new Set([...changes, 'workspace_path must name a project directory inside the run directory'])].sort();
    }
  } else {
    workspace = root;
  }
  if (allowTempWrites) {
    const tempRoots = ['/tmp', '/private/tmp', os.tmpdir()].map(resolvePath);
    for (const name of modified) {
      if (!pyIsAbsolute(name) || isRelativeTo(path.resolve(normpath(name)), workspace)) continue;
      let resolved;
      try {
        resolved = resolvePath(name);
      } catch {
        continue;
      }
      if (!isRelativeTo(resolved, workspace) && tempRoots.some((temp) => isRelativeTo(resolved, temp))) changes.delete(name);
    }
  }
  const originals = new Map(fixtureFiles(task).map((file) => [posix(path.relative(fixture, file)), file]));
  for (const [name] of fixtureDifferences(workspace, originals)) changes.add(name);
  for (const name of originals.keys()) if (isSymlink(path.join(workspace, name))) changes.add(name);
  if (task.check_workspace_snapshot) {
    for (const file of rglob(workspace)) {
      if ((recordPath !== null && samePath(file, recordPath)) || !(isFile(file) || isSymlink(file))) continue;
      const name = posix(path.relative(workspace, file));
      if (!originals.has(name)) changes.add(name);
    }
  }
  return [...changes].sort();
}

export function replicateNumber(record) {
  const replicate = get(record, 'replicate', 1);
  if (!isInt(replicate) || replicate < 1) throw new ValueError('replicate must be a positive integer');
  return replicate;
}

export function runKey(record) {
  return tuple(get(record, 'model_family', null), get(record, 'task_id', null), replicateNumber(record), get(record, 'arm', null));
}

/** Return deterministic failures and diagnostic checks for one audited run. */
export function gradeRun(run, root, { tasks = TASKS, recordPath = null } = {}) {
  root = resolvePath(root);
  if (!isDict(run)) throw new ValueError('A run record must be a JSON object');
  const taskId = get(run, 'task_id', null);
  const family = get(run, 'model_family', null);
  const arm = get(run, 'arm', null);
  if (!isStr(taskId) || !Object.hasOwn(tasks, taskId) || !FAMILIES.includes(family) || !ARMS.includes(arm)) {
    throw new ValueError('Expected a known task_id, model_family, and arm');
  }
  if (!isStr(get(run, 'response_text', null))) throw new ValueError('response_text must be a string');
  const task = tasks[taskId];
  const modified = pathList(run, 'modified_files');
  const failures = {};
  const routing = checkRouting(pathList(run, 'opened_files'), task);
  if (routing.length) failures.routing = routing;
  if (truthy(get(task, 'read_only'))) {
    const workspacePath = get(run, 'workspace_path', null);
    if (workspacePath !== null && (!isStr(workspacePath) || !strip(workspacePath))) {
      throw new ValueError('workspace_path must be a nonempty path string');
    }
    const changes = checkReadOnly(root, task, modified, {
      workspacePath, recordPath, allowTempWrites: taskId === 'c3-codebase-svg-audit',
    });
    if (changes.length) failures.read_only = changes;
  }
  if (!strip(run.response_text)) failures.response = ['Missing candidate response'];
  if (get(run, 'audit_issues', null) !== null) {
    const auditIssues = pathList(run, 'audit_issues');
    if (auditIssues.length) failures.audit = auditIssues;
  }
  const [assetErrors, outputs] = checkAssets(run, root, task);
  if (taskId === 'c1-host-library-match') assetErrors.push(...checkHostLibrary(root, task));
  if (taskId === 'c2-live-ui-alignment') assetErrors.push(...checkToolbarAlignment(root));
  if (assetErrors.length) failures.assets = assetErrors;
  if (taskId === 'c3-codebase-svg-audit') {
    const missingFindings = checkAuditFindings(run.response_text, task.sizes[0]);
    if (missingFindings.length) failures.review = missingFindings;
  } else if (truthy(get(task, 'read_only')) && truthy(get(task, 'fixture'))) {
    const response = casefold(run.response_text).replaceAll('-', ' ');
    const absent = fixtureFiles(task).filter((file) => !response.includes(stemOf(file).replaceAll('-', ' '))).map(nameOf);
    if (absent.length) failures.review = [`Missing review coverage: ${absent.join(', ')}`];
  }
  if (get(task, 'visual') === 'before-after' && !DEFECT.test(run.response_text)) failures.refinement = ['Name the observed defect'];
  const visualErrors = checkVisual(run, root, task, outputs);
  if (visualErrors.length) failures.visual = visualErrors;
  const exactErrors = checkExactMatch(run, root, task);
  if (exactErrors.length) failures.exact_match = exactErrors;
  const replyMissing = checkReply(run, task, visualErrors);
  if (replyMissing.length) failures.reply = replyMissing;
  return {
    task_id: taskId,
    model_family: family,
    arm,
    replicate: replicateNumber(run),
    reply_missing: replyMissing,
    failures,
    ok: Object.keys(failures).length === 0,
  };
}

export function matrixKeys(replicates, { tasks = TASKS } = {}) {
  if (!isInt(replicates) || replicates < 1) throw new ValueError('replicates must be a positive integer');
  const keys = [];
  for (const family of FAMILIES) {
    for (const task of Object.keys(tasks)) {
      for (let replicate = 1; replicate <= replicates; replicate += 1) {
        for (const arm of ARMS) keys.push(tuple(family, task, replicate, arm));
      }
    }
  }
  return keys;
}

export const keyId = (key) => JSON.stringify(key.items);

function indexRecords(records, expected, name) {
  const index = new Map();
  for (const record of records) {
    const key = runKey(record);
    const id = keyId(key);
    if (!expected.has(id)) throw new ValueError(`Unexpected ${name} assignment: ${pyRepr(key)}`);
    if (index.has(id)) throw new ValueError(`duplicate ${name} assignment: ${pyRepr(key)}`);
    index.set(id, record);
  }
  return index;
}

export function validateScore(score, family) {
  if (!isInt(get(score, 'score')) || !(score.score >= 0 && score.score <= 5)) {
    throw new ValueError('A judge score must be an integer from 0 to 5');
  }
  const judge = get(score, 'judge_family');
  if (!FAMILIES.includes(judge) || judge === family) throw new ValueError('A score requires a cross-vendor judge_family');
}

const num = (value) => Number(value);
function median(values) {
  const data = [...values].sort((a, b) => a - b);
  const half = Math.floor(data.length / 2);
  if (!data.length) throw new ValueError('no median for empty data');
  if (data.length % 2) return data[half];
  return new PyFloat((data[half - 1] + data[half]) / 2);
}
const pyMax = (values) => values.reduce((best, value) => (num(value) > num(best) ? value : best));
const pyMin = (values) => values.reduce((best, value) => (num(value) < num(best) ? value : best));
function subtract(a, b) {
  const result = num(a) - num(b);
  return a instanceof PyFloat || b instanceof PyFloat ? new PyFloat(result) : result;
}

/** Decide promotion over the full assigned matrix, retaining baseline failures. */
export function aggregate(gradedRuns, scores, replicates = 1, { tasks = TASKS } = {}) {
  const expected = matrixKeys(replicates, { tasks });
  const expectedIds = new Set(expected.map(keyId));
  const runs = indexRecords(gradedRuns, expectedIds, 'run');
  const judged = indexRecords(scores, expectedIds, 'score');
  for (const [id, score] of judged) validateScore(score, JSON.parse(id)[0]);
  const families = {};
  for (const family of FAMILIES) {
    families[family] = {};
    for (const arm of ARMS) {
      const assignments = expected.filter((key) => key.items[0] === family && key.items[3] === arm);
      const results = assignments.map(keyId).filter((id) => runs.has(id)).map((id) => runs.get(id));
      const ratings = assignments.map(keyId).filter((id) => judged.has(id) && runs.has(id)).map((id) => judged.get(id).score);
      const passed = results.filter((result) => truthy(result.ok)).length;
      families[family][arm] = {
        assigned: assignments.length,
        recorded: results.length,
        passed,
        failed: results.length - passed,
        pass_rate: new PyFloat(passed / assignments.length),
        scored: ratings.length,
        median: ratings.length === assignments.length ? median(ratings) : null,
      };
    }
  }
  const spreads = {};
  for (const arm of ARMS) {
    const medians = Object.values(families).map((arms) => arms[arm].median);
    spreads[arm] = medians.includes(null) ? null : subtract(pyMax(medians), pyMin(medians));
  }
  const comparable = Object.keys(families).filter((family) => ARMS.every((arm) => families[family][arm].median !== null));
  const nonRegressing = comparable.filter((family) => num(families[family].rewrite.median) >= num(families[family].baseline.median));
  const knownFailures = Object.values(families).reduce((total, arms) => total + arms.rewrite.failed, 0);
  const missingRuns = expected.filter((key) => !runs.has(keyId(key)));
  const missingScores = expected.filter((key) => !judged.has(keyId(key)));
  let spreadOk;
  if (spreads.rewrite === null) spreadOk = null;
  else if (num(spreads.rewrite) <= 1.0) spreadOk = true;
  else if (spreads.baseline === null) spreadOk = null;
  else spreadOk = num(spreads.rewrite) < num(spreads.baseline);
  let verdict;
  if (knownFailures || nonRegressing.length < comparable.length || spreadOk === false) verdict = 'fail';
  else if (missingRuns.length || missingScores.length) verdict = 'incomplete';
  else verdict = 'pass';
  return {
    verdict,
    families,
    cross_family_spread: spreads,
    checks: {
      rewrite_deterministic_failures: knownFailures,
      non_regressing_families: nonRegressing,
      spread_within_limit: spreadOk,
    },
    missing_runs: missingRuns,
    missing_scores: missingScores,
  };
}

export function loadRun(file) {
  return [readJson(file), path.dirname(resolvePath(file))];
}

export function loadSuite(suite) {
  return suite === 'core' ? TASKS : readJson(path.join(HERE, SUITES[suite]));
}

const SPEC = {
  prog: 'grade.mjs',
  description: 'Grade audited run records without calling any model or renderer.',
  commands: {
    prepare: {
      help: 'Copy clean inputs to a new project folder and print the prompt',
      options: [
        { names: ['--allow-siblings'], dest: 'allow_siblings', flag: true, help: 'Allow SVG files beside the new project' },
        { names: ['--suite'], dest: 'suite', choices: Object.keys(SUITES), default: 'core' },
      ],
      positionals: [{ dest: 'task_id' }, { dest: 'project' }],
    },
    run: {
      help: 'Grade one audited run',
      options: [{ names: ['--suite'], dest: 'suite', choices: Object.keys(SUITES), default: 'core' }],
      positionals: [{ dest: 'record' }],
    },
    summary: {
      help: 'Grade the assigned matrix and decide promotion',
      options: [
        { names: ['--scores'], dest: 'scores' },
        {
          names: ['--replicates'], dest: 'replicates', default: 1, typeName: 'int',
          type: (value) => {
            if (!/^\s*[+-]?\d+\s*$/.test(value)) throw new ValueError('int');
            return Number.parseInt(value, 10);
          },
        },
        { names: ['--suite'], dest: 'suite', choices: Object.keys(SUITES), default: 'core' },
      ],
      positionals: [{ dest: 'records', nargs: '*' }],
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
    const tasks = loadSuite(args.suite);
    if (args.command === 'prepare') {
      if (!Object.hasOwn(tasks, args.task_id)) throw new ValueError(`Unknown task for the ${args.suite} suite: ${args.task_id}`);
      process.stdout.write(`${prepare(tasks[args.task_id], args.project, { allowSiblings: args.allow_siblings })}\n`);
      return 0;
    }
    if (args.command === 'run') {
      const record = args.record;
      const result = gradeRun(...loadRun(record), { tasks, recordPath: resolvePath(record) });
      process.stdout.write(`${dumps(result, 2)}\n`);
      return result.ok ? 0 : 1;
    }
    const scores = args.scores ? readJson(args.scores) : [];
    if (!isList(scores) || !scores.every(isDict)) throw new ValueError('Scores must be a JSON array of objects');
    const graded = args.records.map((file) => gradeRun(...loadRun(file), { tasks, recordPath: resolvePath(file) }));
    const result = aggregate(graded, scores, args.replicates, { tasks });
    result.runs = graded;
    process.stdout.write(`${dumps(result, 2)}\n`);
    return { pass: 0, fail: 1, incomplete: 2 }[result.verdict];
  } catch (error) {
    if (!isExpectedError(error)) throw error;
    process.stderr.write(`${errorText(error)}\n`);
    return 2;
  }
}

if (isMain(import.meta.url)) process.exitCode = main();
