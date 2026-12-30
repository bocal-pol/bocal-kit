// Adapté de Jaksenc/icon-design (licence MIT, © 2026 Jaksen) — porté de Python en Node.
// Usage : node icon-tool.mjs <check|gallery|audit> ... (voir --help). Aucune dépendance npm, Node >= 20.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const NS = 'http://www.w3.org/2000/svg';
export const TAGS = new Set(['svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon', 'title', 'desc']);
export const ATTRS = new Set(['viewBox', 'width', 'height', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'd', 'points', 'fill', 'fill-rule', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-opacity', 'opacity', 'transform', 'preserveAspectRatio']);
export const INK = new Set([...TAGS].filter((t) => !['svg', 'g', 'title', 'desc'].includes(t)));
export const DEFAULT_SIZES = [12, 16, 20, 24, 32];
export const DEFAULT_FONT = 'system-ui, sans-serif';
export const MAX_DISPLAY_SIZE = 256;
export const SVG_SUFFIXES = new Set(['.svg']);
export const INLINE_SUFFIXES = new Set(['.tsx', '.jsx', '.html', '.htm', '.vue', '.svelte']);
export const SKIP_DIRECTORIES = new Set(['.git', 'node_modules', 'dist', 'build', '.next', '__pycache__']);
export const JSX_ATTRIBUTES = new Map([
  ['strokeWidth', 'stroke-width'], ['strokeLinecap', 'stroke-linecap'], ['strokeLinejoin', 'stroke-linejoin'],
  ['fillRule', 'fill-rule'], ['clipRule', 'clip-rule'], ['fillOpacity', 'fill-opacity'], ['strokeOpacity', 'stroke-opacity'],
]);
export const INLINE_TAG_SOURCE =
  '<!--.*?-->|<!\\[CDATA\\[.*?\\]\\]>|\\{/\\*.*?\\*/\\}|' +
  '<(?<close>/)?(?<tag>[A-Za-z][\\p{L}\\p{N}_:.-]*)(?=[\\s/>])(?:[^<>"\']|"[^"]*"|\'[^\']*\')*>';
export const INLINE_TAG = new RegExp(INLINE_TAG_SOURCE, 'gsu');
export const EXPRESSION = /\{[^{}]*\}/s;
export const INLINE_LITERAL = new RegExp('<!--.*?-->|<!\\[CDATA\\[.*?\\]\\]>|<(?<tag>style|script)\\b[^>]*>.*?</\\k<tag>\\s*>', 'gis');
export const QUOTED_ATTRIBUTE = /"[^"]*"|'[^']*'/g;
export const VUE_BINDING = /<[A-Za-z][^<>]*\s(?:v-[\w:-]+|[:@][\w:-]+)\s*=/;
export const EXTERNAL_SCHEME = /^\s*(?:https?|data):/i;
export const EXTERNAL_URL = /url\(\s*["']?\s*(?:https?|data):/i;
export const SVG_ID_ELEMENTS = new Set(['clipPath', 'mask', 'linearGradient', 'radialGradient']);
export const NON_RENDERING = new Set([...SVG_ID_ELEMENTS, 'defs', 'symbol', 'pattern', 'marker']);
export const PAINT_PROPERTIES = new Set(['fill', 'stroke', 'fill-opacity', 'stroke-opacity', 'stroke-width']);
export const PRESENTATION_PROPERTIES = new Set([...PAINT_PROPERTIES, 'opacity']);
export const CSS_NUMBER = '[+-]?(?:[0-9]+(?:\\.[0-9]*)?|\\.[0-9]+)(?:e[+-]?[0-9]+)?';
const CSS_NUMBER_FULL = new RegExp('^(?:' + CSS_NUMBER + ')$');
const CSS_NUMBER_FULL_I = new RegExp('^(?:' + CSS_NUMBER + ')$', 'i');
export const HEX_COLOR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/;
export const FUNCTIONAL_COLOR = /^(rgba?|hsla?)\(([^()]*)\)$/;
export const HUE_UNIT = /(?:deg|grad|rad|turn)$/;
export const WHITE = new Set(['#fff', '#ffff', '#ffffff', '#ffffffff', 'white']);
export const NAMED_COLORS = new Set(`
    aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet
    brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan
    darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen
    darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey
    darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite
    forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew
    hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue
    lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon
    lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen
    linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen
    mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose
    moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen
    paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple
    red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue
    slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise
    violet wheat white whitesmoke yellow yellowgreen
`.split(/\s+/).filter(Boolean));

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------------------
// Python-flavoured helpers (errors, strings, floats, paths)
// ---------------------------------------------------------------------------

export class ValueError extends Error {}
export class ParseError extends Error {}
export class OSErrorPy extends Error {}
const isExpected = (e) => e instanceof ValueError || e instanceof ParseError || e instanceof OSErrorPy;

class PyFloat {
  constructor(value) { this.value = value; }
}

export function pyStrRepr(s) {
  let q = "'";
  if (s.includes("'") && !s.includes('"')) q = '"';
  let out = q;
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (ch === q || ch === '\\') out += '\\' + ch;
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (c < 0x20 || c === 0x7f) out += '\\x' + c.toString(16).padStart(2, '0');
    else out += ch;
  }
  return out + q;
}

export function pyFloatRepr(x) {
  if (Number.isNaN(x)) return 'nan';
  if (!Number.isFinite(x)) return x < 0 ? '-inf' : 'inf';
  if (x === 0) return Object.is(x, -0) ? '-0.0' : '0.0';
  const [m, ex] = x.toExponential().split('e');
  const e = parseInt(ex, 10);
  const neg = m.startsWith('-');
  const digits = m.replace('-', '').replace('.', '');
  let out;
  if (e >= -4 && e < 16) {
    if (e >= 0) {
      const intLen = e + 1;
      out = digits.length <= intLen ? digits.padEnd(intLen, '0') + '.0' : digits.slice(0, intLen) + '.' + digits.slice(intLen);
    } else {
      out = '0.' + '0'.repeat(-e - 1) + digits;
    }
  } else {
    out = digits[0] + (digits.length > 1 ? '.' + digits.slice(1) : '') + 'e' + (e < 0 ? '-' : '+') + String(Math.abs(e)).padStart(2, '0');
  }
  return (neg ? '-' : '') + out;
}

/** str() of a number that Python holds as int when integral, float otherwise (sizes). */
export function pyNumStr(n) {
  return Number.isInteger(n) ? String(n) : pyFloatRepr(n);
}

const casefold = (s) => s.toUpperCase().toLowerCase();
const pyStrip = (s) => s.trim();

function osError(e, p) {
  const code = e && e.code;
  const win = process.platform === 'win32';
  const table = {
    ENOENT: [2, 'No such file or directory'], EEXIST: [17, 'File exists'], EACCES: [13, 'Permission denied'],
    EPERM: [13, 'Permission denied'], EISDIR: win ? [13, 'Permission denied'] : [21, 'Is a directory'],
    ENOTDIR: [20, 'Not a directory'],
  };
  const [num, text] = table[code] || [e && e.errno ? Math.abs(e.errno) : 0, (e && e.message) || String(e)];
  return new OSErrorPy(`[Errno ${num}] ${text}: ${pyStrRepr(String(p))}`);
}

function utf8ErrorMessage(buf) {
  let i = 0;
  while (i < buf.length) {
    const b = buf[i];
    if (b < 0x80) { i++; continue; }
    let need = 0;
    if (b >= 0xc2 && b <= 0xdf) need = 1;
    else if (b >= 0xe0 && b <= 0xef) need = 2;
    else if (b >= 0xf0 && b <= 0xf4) need = 3;
    else return `'utf-8' codec can't decode byte 0x${b.toString(16).padStart(2, '0')} in position ${i}: invalid start byte`;
    for (let k = 1; k <= need; k++) {
      if (i + k >= buf.length) {
        return k === 1
          ? `'utf-8' codec can't decode byte 0x${b.toString(16).padStart(2, '0')} in position ${i}: unexpected end of data`
          : `'utf-8' codec can't decode bytes in position ${i}-${i + k - 1}: unexpected end of data`;
      }
      const c = buf[i + k];
      let ok = (c & 0xc0) === 0x80;
      if (ok && k === 1) {
        if (b === 0xe0 && c < 0xa0) ok = false;
        if (b === 0xed && c > 0x9f) ok = false;
        if (b === 0xf0 && c < 0x90) ok = false;
        if (b === 0xf4 && c > 0x8f) ok = false;
      }
      if (!ok) return `'utf-8' codec can't decode byte 0x${b.toString(16).padStart(2, '0')} in position ${i}: invalid continuation byte`;
    }
    i += need + 1;
  }
  return 'invalid utf-8';
}

/** Path.read_text(encoding='utf-8'): strict decoding and universal newlines. */
export function readText(p) {
  let buf;
  try {
    buf = fs.readFileSync(p);
  } catch (e) {
    throw osError(e, p);
  }
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buf);
  } catch {
    throw new ValueError(utf8ErrorMessage(buf));
  }
  return text.replace(/\r\n?/g, '\n');
}

const SEP = path.sep;

/** Normalise a path string the way pathlib.Path(str) does (no '..' collapsing). */
export function toPath(p) {
  let s = String(p);
  if (SEP === '\\') s = s.replace(/\//g, '\\');
  const { root } = path.parse(s);
  const rest = s.slice(root.length).split(SEP).filter((seg) => seg !== '' && seg !== '.');
  const joined = rest.join(SEP);
  if (!root && !joined) return '.';
  return root + joined;
}
const joinPy = (dir, name) => (dir.endsWith(SEP) ? dir + name : dir + SEP + name);
export function pySuffix(p) {
  const name = path.basename(p);
  const i = name.lastIndexOf('.');
  return i > 0 && i < name.length - 1 ? name.slice(i) : '';
}
export function pyStem(p) {
  const name = path.basename(p);
  const suffix = pySuffix(p);
  return suffix ? name.slice(0, -suffix.length) : name;
}
const pkey = (p) => (process.platform === 'win32' ? p.toLowerCase() : p);

/** Path.resolve() (non-strict). */
export function resolvePy(p) {
  const abs = path.resolve(p);
  try {
    return fs.realpathSync.native(abs);
  } catch {
    const parent = path.dirname(abs);
    if (parent === abs) return abs;
    return path.join(resolvePy(parent), path.basename(abs));
  }
}
function isRelativeTo(p, base) {
  const rel = path.relative(base, p);
  return !rel.startsWith('..') && !path.isAbsolute(rel);
}
function statOf(p) {
  try {
    return fs.statSync(p, { throwIfNoEntry: false }) || null;
  } catch {
    return null;
  }
}
const isDir = (p) => !!statOf(p)?.isDirectory();
const isFile = (p) => !!statOf(p)?.isFile();

function pyIntParse(s) {
  const t = s.trim();
  if (!/^[+-]?[0-9]+(?:_[0-9]+)*$/.test(t)) {
    throw new ValueError(`invalid literal for int() with base 10: ${pyStrRepr(s)}`);
  }
  return parseInt(t.replace(/_/g, ''), 10);
}
function pyFloatParse(s) {
  const t = s.trim();
  const low = t.toLowerCase();
  if (/^[+-]?(?:inf|infinity)$/.test(low)) return low.startsWith('-') ? -Infinity : Infinity;
  if (/^[+-]?nan$/.test(low)) return NaN;
  if (!/^[+-]?(?:[0-9]+(?:_[0-9]+)*(?:\.(?:[0-9]+(?:_[0-9]+)*)?)?|\.[0-9]+(?:_[0-9]+)*)(?:e[+-]?[0-9]+(?:_[0-9]+)*)?$/.test(low)) {
    throw new ValueError(`could not convert string to float: ${pyStrRepr(s)}`);
  }
  return Number(low.replace(/_/g, ''));
}

// ---------------------------------------------------------------------------
// JSON (json.dumps(indent=2) and a json.loads with duplicate-key rejection)
// ---------------------------------------------------------------------------

const FLOAT_KEYS = new Set(['viewBox', 'stroke_widths', 'effective_stroke_px', 'reference_stroke_px', 'ratio', 'use_size']);

function jsonString(s) {
  return JSON.stringify(s).replace(/[\u0080-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
}

/** json.dumps(value, indent=2). Numbers under FLOAT_KEYS are printed as Python floats (24 -> 24.0). */
export function dumps(value, indent = 2, floatCtx = false, level = 0) {
  if (value === null || value === undefined) return 'null';
  if (value instanceof PyFloat) return pyFloatRepr(value.value);
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') {
    if (floatCtx || !Number.isInteger(value)) return pyFloatRepr(value);
    return String(value);
  }
  if (typeof value === 'string') return jsonString(value);
  const pad = ' '.repeat(indent * (level + 1));
  const close = ' '.repeat(indent * level);
  if (Array.isArray(value)) {
    if (!value.length) return '[]';
    return '[\n' + value.map((v) => pad + dumps(v, indent, floatCtx, level + 1)).join(',\n') + '\n' + close + ']';
  }
  const entries = value instanceof Map ? [...value.entries()] : Object.entries(value);
  if (!entries.length) return '{}';
  return '{\n' + entries.map(([k, v]) => pad + jsonString(k) + ': ' + dumps(v, indent, FLOAT_KEYS.has(k), level + 1)).join(',\n') + '\n' + close + '}';
}

class JsonDecodeError extends ValueError {}

export function uniqueObject(pairs) {
  const obj = new Map();
  for (const [key, value] of pairs) {
    if (obj.has(key)) throw new ValueError('duplicate JSON key: ' + key);
    obj.set(key, value);
  }
  return obj;
}

/** json.loads(text, object_pairs_hook=unique_object). Objects become Map, floats become PyFloat, ints stay numbers. */
export function loadsUnique(doc) {
  const fail = (msg, pos) => {
    const line = (doc.slice(0, pos).match(/\n/g) || []).length + 1;
    const nl = doc.lastIndexOf('\n', pos - 1);
    const col = pos > 0 && nl >= 0 ? pos - nl : pos + 1;
    throw new JsonDecodeError(`${msg}: line ${line} column ${col} (char ${pos})`);
  };
  if (doc.startsWith('\ufeff')) fail('Unexpected UTF-8 BOM (decode using utf-8-sig)', 0);
  const ws = (i) => {
    while (i < doc.length && ' \t\n\r'.includes(doc[i])) i++;
    return i;
  };
  const NUM = /-?(?:0|[1-9][0-9]*)(\.[0-9]+)?([eE][-+]?[0-9]+)?/y;
  function parseString(i) {
    const begin = i - 1;
    let out = '';
    for (;;) {
      let j = i;
      while (j < doc.length && doc[j] !== '"' && doc[j] !== '\\' && doc.charCodeAt(j) >= 0x20) j++;
      out += doc.slice(i, j);
      if (j >= doc.length) fail('Unterminated string starting at', begin);
      const ch = doc[j];
      if (ch === '"') return [out, j + 1];
      if (ch !== '\\') fail('Invalid control character at', j);
      const esc = doc[j + 1];
      if (esc === undefined) fail('Unterminated string starting at', begin);
      if (esc !== 'u') {
        const map = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
        if (!(esc in map)) fail('Invalid \\escape', j);
        out += map[esc];
        i = j + 2;
      } else {
        const hex = doc.slice(j + 2, j + 6);
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail('Invalid \\uXXXX escape', j + 1);
        let code = parseInt(hex, 16);
        i = j + 6;
        if (code >= 0xd800 && code <= 0xdbff && doc.slice(i, i + 2) === '\\u' && /^[0-9a-fA-F]{4}$/.test(doc.slice(i + 2, i + 6))) {
          const low = parseInt(doc.slice(i + 2, i + 6), 16);
          if (low >= 0xdc00 && low <= 0xdfff) {
            code = 0x10000 + ((code - 0xd800) << 10) + (low - 0xdc00);
            i += 6;
          }
        }
        out += String.fromCodePoint(code);
      }
    }
  }
  function parseValue(i) {
    const ch = doc[i];
    if (ch === '"') return parseString(i + 1);
    if (ch === '{') {
      const pairs = [];
      i = ws(i + 1);
      if (doc[i] === '}') return [uniqueObject(pairs), i + 1];
      if (doc[i] !== '"') fail('Expecting property name enclosed in double quotes', i);
      for (;;) {
        let key;
        [key, i] = parseString(i + 1);
        i = ws(i);
        if (doc[i] !== ':') fail("Expecting ':' delimiter", i);
        i = ws(i + 1);
        let val;
        [val, i] = parseValue(i);
        pairs.push([key, val]);
        i = ws(i);
        const c = doc[i];
        i = ws(i + 1);
        if (c === '}') break;
        if (c !== ',') fail("Expecting ',' delimiter", i - 1);
        const commaAt = i - 1;
        if (doc[i] === '}') fail('Illegal trailing comma before end of object', commaAt);
        if (doc[i] !== '"') fail('Expecting property name enclosed in double quotes', i);
      }
      return [uniqueObject(pairs), i];
    }
    if (ch === '[') {
      const arr = [];
      i = ws(i + 1);
      if (doc[i] === ']') return [arr, i + 1];
      for (;;) {
        let val;
        [val, i] = parseValue(i);
        arr.push(val);
        i = ws(i);
        const c = doc[i];
        i = ws(i + 1);
        if (c === ']') break;
        if (c !== ',') fail("Expecting ',' delimiter", i - 1);
        if (doc[i] === ']') fail('Illegal trailing comma before end of array', i - 1);
      }
      return [arr, i];
    }
    if (doc.startsWith('null', i)) return [null, i + 4];
    if (doc.startsWith('true', i)) return [true, i + 4];
    if (doc.startsWith('false', i)) return [false, i + 5];
    NUM.lastIndex = i;
    const m = NUM.exec(doc);
    if (m) return [m[1] || m[2] ? new PyFloat(Number(m[0])) : Number(m[0]), i + m[0].length];
    if (doc.startsWith('NaN', i)) return [new PyFloat(NaN), i + 3];
    if (doc.startsWith('Infinity', i)) return [new PyFloat(Infinity), i + 8];
    if (doc.startsWith('-Infinity', i)) return [new PyFloat(-Infinity), i + 9];
    return fail('Expecting value', i);
  }
  const start = ws(0);
  const [value, end] = parseValue(start);
  const after = ws(end);
  if (after !== doc.length) fail('Extra data', after);
  return value;
}

// ---------------------------------------------------------------------------
// Minimal XML (ElementTree-compatible subset)
// ---------------------------------------------------------------------------

export class Element {
  constructor(tag, attrib = new Map()) {
    this.tag = tag;
    this.attrib = attrib;
    this.text = null;
    this.tail = null;
    this.children = [];
  }

  get(key, dflt = null) {
    return this.attrib.has(key) ? this.attrib.get(key) : dflt;
  }

  set(key, value) {
    this.attrib.set(key, String(value));
  }

  find(tag) {
    return this.children.find((c) => c.tag === tag) || null;
  }

  insert(index, child) {
    this.children.splice(index, 0, child);
  }

  get length() {
    return this.children.length;
  }

  * iter() {
    const stack = [this];
    while (stack.length) {
      const node = stack.pop();
      yield node;
      for (let i = node.children.length - 1; i >= 0; i--) stack.push(node.children[i]);
    }
  }

  clone() {
    const copy = new Element(this.tag, new Map(this.attrib));
    copy.text = this.text;
    copy.tail = this.tail;
    copy.children = this.children.map((c) => c.clone());
    return copy;
  }
}

const NAME_START = '\\p{L}_:';
const NAME_RE = new RegExp(`[${NAME_START}][\\p{L}\\p{N}_:.\\-\\u00B7\\p{M}]*`, 'uy');
const XML_NS = 'http://www.w3.org/XML/1998/namespace';
const BAD_CHARS = /[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/;

function validCodePoint(c) {
  return c === 0x9 || c === 0xa || c === 0xd || (c >= 0x20 && c <= 0xd7ff) || (c >= 0xe000 && c <= 0xfffd) || (c >= 0x10000 && c <= 0x10ffff);
}

/** ET.fromstring: strict subset of XML 1.0 with namespaces; comments and PIs are dropped. */
export function fromstring(input) {
  const src = String(input).replace(/\r\n?/g, '\n');
  const n = src.length;
  let i = src.charCodeAt(0) === 0xfeff ? 1 : 0;
  const lineStarts = [0];
  for (let k = 0; k < n; k++) if (src[k] === '\n') lineStarts.push(k + 1);
  const fail = (msg, at) => {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= at) lo = mid;
      else hi = mid - 1;
    }
    throw new ParseError(`${msg}: line ${lo + 1}, column ${at - lineStarts[lo]}`);
  };
  const invalid = (at) => fail('not well-formed (invalid token)', at);
  const isWs = (c) => c === ' ' || c === '\t' || c === '\n';
  const skipWs = () => {
    while (i < n && isWs(src[i])) i++;
  };

  // XML declaration
  if (src.startsWith('<?xml', i) && /[\s?]/.test(src[i + 5] || 'x')) {
    const end = src.indexOf('?>', i);
    if (end < 0) fail('unclosed token', i);
    i = end + 2;
  }

  const stack = [];
  let root = null;
  let nsScope = new Map([['xml', XML_NS]]);
  const nsStack = [];
  let textBuf = '';
  let lastChild = null; // last closed child of current element (for tail)

  const flush = () => {
    if (!textBuf) return;
    const top = stack[stack.length - 1];
    if (lastChild) lastChild.tail = (lastChild.tail || '') + textBuf;
    else if (top) top.text = (top.text || '') + textBuf;
    textBuf = '';
  };

  function parseReference() {
    // src[i] === '&'
    const semi = src.indexOf(';', i);
    if (src[i + 1] === '#') {
      const m = /^&#(?:x([0-9a-fA-F]+)|([0-9]+));/.exec(src.slice(i, semi < 0 ? i + 12 : semi + 1));
      if (!m) invalid(i + 1);
      const code = m[1] ? parseInt(m[1], 16) : parseInt(m[2], 10);
      if (!validCodePoint(code)) fail('reference to invalid character number', i);
      i += m[0].length;
      return String.fromCodePoint(code);
    }
    NAME_RE.lastIndex = i + 1;
    const m = NAME_RE.exec(src);
    if (!m) invalid(i + 1);
    if (src[i + 1 + m[0].length] !== ';') invalid(i + 1 + m[0].length);
    const table = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
    if (!(m[0] in table)) fail('undefined entity', i);
    i += m[0].length + 2;
    return table[m[0]];
  }

  function readName() {
    NAME_RE.lastIndex = i;
    const m = NAME_RE.exec(src);
    if (!m) invalid(i);
    i += m[0].length;
    return m[0];
  }

  function splitQName(name, at) {
    const parts = name.split(':');
    if (parts.length > 2 || parts.some((p) => !p)) invalid(at);
    return parts.length === 2 ? parts : [null, parts[0]];
  }

  function startTag() {
    const tagAt = i;
    i++; // '<'
    const rawName = readName();
    const rawAttrs = [];
    let selfClose = false;
    for (;;) {
      const before = i;
      skipWs();
      const hadWs = i > before;
      if (i >= n) fail('unclosed token', tagAt);
      if (src[i] === '>') { i++; break; }
      if (src[i] === '/') {
        if (i + 1 >= n) fail('unclosed token', tagAt);
        if (src[i + 1] !== '>') invalid(i + 1);
        i += 2;
        selfClose = true;
        break;
      }
      if (!hadWs) invalid(i);
      const attrAt = i;
      const name = readName();
      skipWs();
      if (i >= n) fail('unclosed token', tagAt);
      if (src[i] !== '=') invalid(i);
      i++;
      skipWs();
      const quote = src[i];
      if (i >= n) fail('unclosed token', tagAt);
      if (quote !== '"' && quote !== "'") invalid(i);
      i++;
      let value = '';
      for (;;) {
        if (i >= n) fail('unclosed token', tagAt);
        const c = src[i];
        if (c === quote) { i++; break; }
        if (c === '<') invalid(i);
        if (c === '&') { value += parseReference(); continue; }
        if (BAD_CHARS.test(c)) invalid(i);
        value += c === '\n' || c === '\t' ? ' ' : c;
        i++;
      }
      if (rawAttrs.some(([k]) => k === name)) fail('duplicate attribute', attrAt);
      rawAttrs.push([name, value, attrAt]);
    }
    // Namespace declarations
    let scope = nsScope;
    let declared = false;
    for (const [name, value] of rawAttrs) {
      if (name === 'xmlns' || name.startsWith('xmlns:')) {
        if (!declared) { scope = new Map(scope); declared = true; }
        scope.set(name === 'xmlns' ? '' : name.slice(6), value);
      }
    }
    const [prefix, local] = splitQName(rawName, tagAt + 1);
    let tag;
    if (prefix !== null) {
      if (!scope.has(prefix)) fail('unbound prefix', tagAt);
      tag = `{${scope.get(prefix)}}${local}`;
    } else if (scope.get('')) {
      tag = `{${scope.get('')}}${local}`;
    } else {
      tag = local;
    }
    const attrib = new Map();
    for (const [name, value, at] of rawAttrs) {
      if (name === 'xmlns' || name.startsWith('xmlns:')) continue;
      const [p, l] = splitQName(name, at);
      let key = l;
      if (p !== null) {
        if (!scope.has(p)) fail('unbound prefix', at);
        key = `{${scope.get(p)}}${l}`;
      }
      if (attrib.has(key)) fail('duplicate attribute', at);
      attrib.set(key, value);
    }
    const el = new Element(tag, attrib);
    flush();
    const parent = stack[stack.length - 1];
    if (parent) parent.children.push(el);
    else root = el;
    if (selfClose) {
      lastChild = el;
      return;
    }
    stack.push(el);
    nsStack.push(nsScope);
    nsScope = scope;
    lastChild = null;
  }

  function endTag() {
    const at = i;
    i += 2;
    const rawName = readName();
    skipWs();
    if (i >= n) fail('unclosed token', at);
    if (src[i] !== '>') invalid(i);
    i++;
    const top = stack[stack.length - 1];
    // Compare raw names via re-resolution: store the raw name on the element stack.
    if (!top || top.__raw !== rawName) fail('mismatched tag', at + 2);
    flush();
    stack.pop();
    nsScope = nsStack.pop();
    lastChild = top;
    delete top.__raw;
  }

  // Wrap startTag to remember the raw name for the mismatched-tag check.
  const startTagInner = startTag;
  function startTagTracked() {
    const save = i + 1;
    startTagInner();
    // After startTagInner, if the element was pushed it is the stack top; recover its raw name.
    const top = stack[stack.length - 1];
    if (top && top.__raw === undefined) {
      NAME_RE.lastIndex = save;
      top.__raw = NAME_RE.exec(src)[0];
    }
  }

  function skipMisc(allowText) {
    for (;;) {
      if (src.startsWith('<!--', i)) {
        const end = src.indexOf('-->', i + 4);
        if (end < 0) fail('unclosed token', i);
        { const dd = src.slice(i + 4, end).indexOf('--'); if (dd >= 0) invalid(i + 4 + dd + 2); }
        i = end + 3;
      } else if (src.startsWith('<?', i)) {
        const end = src.indexOf('?>', i);
        if (end < 0) fail('unclosed token', i);
        if (/^<\?xml(?:\s|\?)/i.test(src.slice(i, i + 7))) fail('XML or text declaration not at start of entity', i);
        i = end + 2;
      } else if (isWs(src[i])) {
        i++;
      } else {
        return;
      }
      if (i >= n) return;
    }
  }

  // Prolog
  skipMisc();
  if (i >= n) fail('no element found', n);
  if (src[i] !== '<') invalid(i + 1);
  if (src.startsWith('<!', i)) invalid(i + 1);
  if (src[i + 1] === '/') invalid(i + 1);
  startTagTracked();

  // Content
  while (stack.length) {
    if (i >= n) fail('no element found', n);
    const c = src[i];
    if (c === '<') {
      if (src.startsWith('<!--', i)) {
        const end = src.indexOf('-->', i + 4);
        if (end < 0) fail('unclosed token', i);
        { const dd = src.slice(i + 4, end).indexOf('--'); if (dd >= 0) invalid(i + 4 + dd + 2); }
        i = end + 3;
      } else if (src.startsWith('<![CDATA[', i)) {
        const end = src.indexOf(']]>', i + 9);
        if (end < 0) fail('unclosed CDATA section', n);
        const body = src.slice(i + 9, end);
        if (BAD_CHARS.test(body)) invalid(i + 9);
        textBuf += body;
        i = end + 3;
      } else if (src.startsWith('<?', i)) {
        const end = src.indexOf('?>', i);
        if (end < 0) fail('unclosed token', i);
        if (/^<\?xml(?:\s|\?)/i.test(src.slice(i, i + 7))) fail('XML or text declaration not at start of entity', i);
        i = end + 2;
      } else if (src[i + 1] === '/') {
        endTag();
      } else if (src[i + 1] === '!') {
        invalid(i + 1);
      } else {
        startTagTracked();
      }
    } else if (c === '&') {
      textBuf += parseReference();
    } else {
      let j = i;
      while (j < n && src[j] !== '<' && src[j] !== '&') j++;
      const chunk = src.slice(i, j);
      const bad = chunk.search(BAD_CHARS);
      if (bad >= 0) invalid(i + bad);
      const close = chunk.indexOf(']]>');
      if (close >= 0) invalid(i + close + 2);
      textBuf += chunk;
      i = j;
    }
  }
  // Epilogue
  skipMisc();
  if (i < n) fail('junk after document element', i);
  return root;
}

function escapeCdata(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function escapeAttrib(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    .replace(/\r/g, '&#13;').replace(/\n/g, '&#10;').replace(/\t/g, '&#09;');
}

/** ET.tostring(elem, encoding='unicode') with the default namespace registered as SVG. */
export function tostring(elem) {
  const namespaces = new Map(); // uri -> prefix
  const qnames = new Map();
  const addQname = (qname) => {
    if (qnames.has(qname)) return;
    if (qname.startsWith('{')) {
      const [uri, tag] = qname.slice(1).split('}', 2);
      let prefix;
      if (uri === NS) prefix = '';
      else if (namespaces.has(uri)) prefix = namespaces.get(uri);
      else prefix = 'ns' + namespaces.size;
      if (uri === NS && !namespaces.has(uri)) namespaces.set(uri, '');
      else if (!namespaces.has(uri)) namespaces.set(uri, prefix);
      qnames.set(qname, prefix ? `${prefix}:${tag}` : tag);
    } else {
      qnames.set(qname, qname);
    }
  };
  for (const node of elem.iter()) {
    addQname(node.tag);
    for (const key of node.attrib.keys()) addQname(key);
  }
  const out = [];
  const write = (node, ns) => {
    const tag = qnames.get(node.tag);
    out.push('<' + tag);
    if (node.attrib.size || ns) {
      if (ns) {
        for (const [uri, prefix] of [...ns.entries()].sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0))) {
          out.push(` xmlns${prefix ? ':' + prefix : ''}="${escapeAttrib(uri)}"`);
        }
      }
      for (const [k, v] of node.attrib) out.push(` ${qnames.get(k)}="${escapeAttrib(v)}"`);
    }
    if (node.text || node.children.length) {
      out.push('>');
      if (node.text) out.push(escapeCdata(node.text));
      for (const child of node.children) write(child, null);
      out.push(`</${tag}>`);
    } else {
      out.push(' />');
    }
    if (node.tail) out.push(escapeCdata(node.tail));
  };
  write(elem, namespaces.size ? namespaces : null);
  return out.join('');
}

export const ET = { fromstring, tostring, Element, ParseError };

// ---------------------------------------------------------------------------
// SVG helpers
// ---------------------------------------------------------------------------

export function localName(name) {
  return name.slice(name.lastIndexOf('}') + 1);
}

export function parseViewBox(value) {
  const values = (value || '').trim().split(/[\s,]+/);
  if (values.length === 4 && values.every((v) => CSS_NUMBER_FULL_I.test(v))) {
    const grid = values.map(Number);
    if (grid.every(Number.isFinite) && Math.min(grid[2], grid[3]) > 0) return grid;
  }
  throw new ValueError('viewBox needs four finite numbers and positive width/height');
}

export function requireDrawing(root) {
  for (const node of root.iter()) if (INK.has(localName(node.tag))) return;
  throw new ValueError('SVG has no drawing elements');
}

export function parseAuditSvg(raw, inline = false) {
  const upper = raw.toUpperCase();
  if (upper.includes('<!DOCTYPE') || upper.includes('<!ENTITY')) {
    throw new ValueError('DTD and entity declarations are not supported');
  }
  let root;
  if (inline) {
    const wrapper = fromstring('<doc xmlns:xlink="http://www.w3.org/1999/xlink">' + raw + '</doc>');
    if (wrapper.children.length !== 1) throw new ValueError('expected one inline SVG element');
    root = wrapper.children[0];
    for (const node of root.iter()) {
      for (const [name, target] of JSX_ATTRIBUTES) {
        if (node.attrib.has(name)) {
          const value = node.attrib.get(name);
          node.attrib.delete(name);
          if (!node.attrib.has(target)) node.attrib.set(target, value);
        }
      }
    }
  } else {
    root = fromstring(raw);
  }
  return root;
}

export function svgText(p) {
  const root = parseAuditSvg(readText(p));
  if (root.tag !== '{' + NS + '}svg') throw new ValueError('root must be svg with the SVG namespace');
  parseViewBox(root.get('viewBox'));
  for (const node of root.iter()) {
    const tag = localName(node.tag);
    if (!node.tag.startsWith('{' + NS + '}') || !TAGS.has(tag)) throw new ValueError('unsupported SVG element: ' + node.tag);
    if (tag === 'path' && !(node.get('d', '') || '').trim()) throw new ValueError('path is empty');
    for (const [key, value] of node.attrib) {
      if (!ATTRS.has(key) || /url\s*\(|javascript:|data:|https?:/i.test(value)) {
        throw new ValueError('unsupported SVG attribute or value: ' + key);
      }
    }
  }
  requireDrawing(root);
  return root;
}

// ---------------------------------------------------------------------------
// Path discovery
// ---------------------------------------------------------------------------

export function walkFiles(top, suffixes, errors) {
  const result = [];
  const visit = (dir) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (e) {
      errors.push(osError(e, dir).message);
      return;
    }
    const dirs = [];
    const files = [];
    for (const entry of entries) {
      const full = joinPy(dir, entry.name);
      let directory = entry.isDirectory();
      if (entry.isSymbolicLink()) directory = isDir(full);
      else if (!directory && !entry.isFile()) directory = false;
      (directory ? dirs : files).push([entry.name, entry.isSymbolicLink()]);
    }
    const names = (list) => list.map((x) => x[0]).sort();
    for (const name of names(files)) {
      const candidate = joinPy(dir, name);
      if (suffixes.has(pySuffix(candidate).toLowerCase()) && isFile(candidate)) result.push(candidate);
    }
    for (const [name, link] of dirs.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))) {
      if (SKIP_DIRECTORIES.has(name)) continue;
      if (!link) visit(joinPy(dir, name));
    }
  };
  visit(top);
  return result;
}

export function collectPaths(inputs, suffixes, errors) {
  const paths = new Map();
  for (const input of inputs) {
    const p = toPath(input);
    let candidates;
    if (isDir(p)) {
      candidates = walkFiles(p, suffixes, errors);
    } else if (isFile(p) && suffixes.has(pySuffix(p).toLowerCase())) {
      candidates = [p];
    } else {
      errors.push(`${p}: expected a directory or a file ending in ${[...suffixes].sort().join(', ')}`);
      continue;
    }
    for (const candidate of candidates) {
      try {
        const key = pkey(resolvePy(candidate));
        if (!paths.has(key)) paths.set(key, candidate);
      } catch (e) {
        errors.push(`${candidate}: ${e.message}`);
      }
    }
  }
  return paths;
}

export function groupedPaths(inputs, neighbors, suffixes, errors) {
  const targets = collectPaths(inputs, suffixes, errors);
  const hosts = collectPaths(neighbors, suffixes, errors);
  return [[...hosts.values()], [...targets.entries()].filter(([resolved]) => !hosts.has(resolved)).map(([, p]) => p)];
}

// ---------------------------------------------------------------------------
// Manifest inspection
// ---------------------------------------------------------------------------

const isInt = (v) => typeof v === 'number';
const isMap = (v) => v instanceof Map;
const mget = (m, key, dflt) => (m.has(key) ? m.get(key) : dflt);

function toPlain(value) {
  if (value instanceof Map) {
    const obj = {};
    for (const [k, v] of value) Object.defineProperty(obj, k, { value: toPlain(v), enumerable: true, writable: true, configurable: true });
    return obj;
  }
  if (Array.isArray(value)) return value.map(toPlain);
  if (value instanceof PyFloat) return value.value;
  return value;
}

export function inspect(manifest) {
  const errors = [];
  const rows = [];
  let data;
  const manifestPath = toPath(manifest);
  try {
    data = loadsUnique(readText(manifestPath));
    if (!isMap(data) || !isInt(data.get('version')) || data.get('version') !== 1 || !Array.isArray(data.get('icons'))) {
      throw new ValueError('expected version 1 and an icons array');
    }
    if (!isMap(mget(data, 'concepts', new Map()))) throw new ValueError('concepts must be an object');
  } catch (exc) {
    if (!isExpected(exc)) throw exc;
    return [[exc.message], []];
  }
  const names = new Set();
  const ids = new Set();
  const used = new Set();
  const base = path.dirname(resolvePy(manifestPath));
  const concepts = mget(data, 'concepts', new Map());
  data.get('icons').forEach((item, n) => {
    try {
      if (!isMap(item)) throw new ValueError('icon must be an object');
      const ident = item.get('id');
      if (typeof ident !== 'string' || !/^[a-z][a-z0-9-]*$/.test(ident)) throw new ValueError('id must be lowercase hyphenated text');
      ids.add(ident);
      for (const field of ['aliases', 'tags', 'parts']) {
        const list = mget(item, field, []);
        if (!Array.isArray(list) || !list.every((v) => typeof v === 'string' && v.trim())) {
          throw new ValueError(field + ' must be an array of nonempty strings');
        }
      }
      for (const name of [ident, ...mget(item, 'aliases', [])]) {
        if (names.has(casefold(name))) errors.push('duplicate id or alias: ' + name);
        names.add(casefold(name));
      }
      const variants = item.get('variants');
      if (!Array.isArray(variants) || !variants.length) throw new ValueError('variants must be a nonempty array');
      const seen = new Set();
      for (const variant of variants) {
        try {
          if (!isMap(variant)) throw new ValueError('variant must be an object');
          const useSizes = mget(variant, 'use_sizes', []);
          if (!Array.isArray(useSizes) || useSizes.some((v) => !isInt(v) || v <= 0)) {
            throw new ValueError('use_sizes must be an array of positive integers');
          }
          const size = variant.get('size');
          const style = variant.get('style');
          const filename = variant.get('file');
          if (!isInt(size) || size <= 0 || typeof style !== 'string' || !style.trim() || typeof filename !== 'string') {
            throw new ValueError('variant needs positive integer size, style, and file');
          }
          const seenKey = size + '\u0000' + style;
          if (seen.has(seenKey)) errors.push('duplicate variant: ' + ident);
          seen.add(seenKey);
          const file = resolvePy(path.resolve(base, filename));
          if (!isRelativeTo(file, base) || pySuffix(file).toLowerCase() !== '.svg') {
            throw new ValueError('SVG file must stay inside the manifest directory');
          }
          used.add(pkey(file));
          const root = svgText(file);
          const entry = toPlain(item);
          entry._concepts = [...concepts.entries()].filter(([, v]) => v === ident).map(([k]) => k);
          rows.push([entry, toPlain(variant), root]);
        } catch (exc) {
          if (!isExpected(exc)) throw exc;
          errors.push(ident + ': ' + exc.message);
        }
      }
    } catch (exc) {
      if (!isExpected(exc)) throw exc;
      errors.push('icon ' + n + ': ' + exc.message);
    }
  });
  for (const [concept, target] of concepts) {
    if (!concept.trim() || typeof target !== 'string' || !ids.has(target)) errors.push('unresolved concept: ' + concept);
  }
  for (const p of rglobFiles(base)) {
    if (pySuffix(p).toLowerCase() === '.svg' && !used.has(pkey(resolvePy(p)))) {
      errors.push('unregistered SVG: ' + path.relative(base, p));
    }
  }
  if (!data.get('icons').length) errors.push('icons array is empty');
  return [errors, rows];
}

function rglobFiles(base) {
  const result = [];
  const visit = (dir) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (isFile(full)) result.push(full);
    }
  };
  visit(base);
  return result;
}

// ---------------------------------------------------------------------------
// Gallery
// ---------------------------------------------------------------------------

export function htmlEscape(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
}

export function glyph(root, size, { label = null } = {}) {
  const result = root.clone();
  const vb = parseViewBox(root.get('viewBox'));
  result.set('width', pyFloatRepr((size * vb[2]) / vb[3]));
  result.set('height', pyNumStr(size));
  if (label === null) {
    result.set('aria-hidden', 'true');
  } else {
    result.set('role', 'img');
    result.set('aria-label', label);
    let title = result.find(`{${NS}}title`);
    if (title === null) {
      title = new Element(`{${NS}}title`);
      result.insert(0, title);
    }
    title.text = label;
  }
  return tostring(result);
}

export function gallery(rows, sizes = DEFAULT_SIZES, fontFamily = DEFAULT_FONT, { initialSize = null, grouped = false } = {}) {
  if (!/^[A-Za-z0-9 ,_-]+$/.test(fontFamily)) {
    throw new ValueError('font family must be a local font stack using letters, numbers, spaces, commas, underscores, or hyphens');
  }
  const esc = htmlEscape;
  const cards = [];
  const family = [];
  let dividerAdded = false;
  for (const [item, variant, root] of rows) {
    const master = variant.size;
    const label = item.id + ' · ' + pyNumStr(master) + ' master · ' + variant.style;
    const search = [label, ...(item.aliases || []), ...(item.tags || []), ...(item.parts || []), ...(item._concepts || [])].join(' ');
    const vb = parseViewBox(root.get('viewBox'));
    let metadata = ` data-search="${esc(search.toLowerCase())}" data-master="${pyNumStr(master)}"` +
      ` data-ratio="${pyFloatRepr(vb[2] / vb[3])}" data-style="${esc(variant.style)}"`;
    let groupLabel = '';
    if (grouped) {
      const group = item.group;
      if (group === 'target' && !dividerAdded) {
        family.push('<span class="family-divider" aria-hidden="true"></span>');
        dividerAdded = true;
      }
      metadata += ` data-group="${group}"`;
      groupLabel = '<span class="group-label">' + (group === 'neighbor' ? 'Host' : 'New') + '</span>';
    }
    family.push(`<span class="family-item" title="${esc(label)}"${metadata}>${glyph(root, master, { label })}</span>`);
    const samples = [...new Set([...sizes, 96])]
      .map((size) => '<figure>' + glyph(root, size) + '<figcaption>' + size + ' px</figcaption></figure>').join('');
    const use = (variant.use_sizes || []).map(String).join(', ') || 'not recorded';
    cards.push('<article class="card"' + metadata + '>' +
      '<div class="context" style="font-family:' + esc(fontFamily) + '">' + glyph(root, master) + '<span class="sample-text">Example text</span></div>' +
      '<div class="meta">' + esc(label) + ' · <span class="display-size">' + pyNumStr(master) + '</span> px display' + groupLabel + '</div>' +
      '<details><summary>Inspect ' + esc(item.id) + '</summary><div class="samples">' + samples + '</div><p>' + esc(variant.file) + '</p><p>Intended display sizes: ' + esc(use) + '</p></details></article>');
  }
  let template;
  try {
    template = readText(path.resolve(THIS_DIR, '..', 'assets/gallery.html'));
  } catch (e) {
    if (e instanceof OSErrorPy || e instanceof ValueError) throw e;
    throw e;
  }
  const replacements = {
    SIZES: sizes.map((n) => `<option value="${n}"${n === initialSize ? ' selected' : ''}>${n} px</option>`).join(''),
    STYLES: [...new Set(rows.map(([, v]) => v.style))].sort().map((s) => '<option>' + esc(s) + '</option>').join(''),
    FONT: esc(fontFamily),
    FAMILY: family.join(''),
    CARDS: cards.join(''),
  };
  return template.replace(/@@(SIZES|STYLES|FONT|FAMILY|CARDS)@@/g, (_, key) => replacements[key]);
}

export function looseGallery(inputs, neighbors) {
  const errors = [];
  const rows = [];
  const [hosts, targets] = groupedPaths(inputs, neighbors, SVG_SUFFIXES, errors);
  if (!(hosts.length || targets.length || errors.length)) errors.push('no SVG files found');
  if (neighbors.length && !hosts.length && !errors.length) errors.push('no SVG files found in the neighbors');
  for (const [group, paths] of [['neighbor', hosts], ['target', targets]]) {
    for (const p of paths) {
      try {
        const root = svgText(p);
        const height = parseViewBox(root.get('viewBox'))[3];
        const stroked = [...root.iter()].some((node) => (node.get('stroke', 'none') || '').trim().toLowerCase() !== 'none');
        const item = { id: pyStem(p), group };
        const variant = { size: height, style: stroked ? 'stroke' : 'fill', file: String(p) };
        rows.push([item, variant, root]);
      } catch (exc) {
        if (!isExpected(exc)) throw exc;
        errors.push(`${p}: ${exc.message}`);
      }
    }
  }
  return [errors, rows];
}

export function galleryInputs(inputs, neighbors) {
  const paths = inputs.map(toPath);
  const manifests = paths.filter((p) => pySuffix(p).toLowerCase() === '.json');
  if (manifests.length) {
    if (paths.length !== 1 || neighbors.length) return [['cannot mix a JSON manifest with other inputs or neighbors'], []];
    return inspect(manifests[0]);
  }
  return looseGallery(paths, neighbors);
}

// ---------------------------------------------------------------------------
// Audit
// ---------------------------------------------------------------------------

export function extractInlineSvgs(source, text) {
  const starts = [];
  const blocks = [];
  const re = new RegExp(INLINE_TAG.source, INLINE_TAG.flags);
  let match;
  while ((match = re.exec(text)) !== null) {
    const { close, tag } = match.groups;
    if ((tag || '').toLowerCase() !== 'svg') continue;
    let start;
    if (close) {
      if (!starts.length) continue;
      let firstChild;
      [start, firstChild] = starts.pop();
      blocks.length = Math.min(blocks.length, firstChild);
    } else if (match[0].endsWith('/>')) {
      start = match.index;
    } else {
      starts.push([match.index, blocks.length]);
      continue;
    }
    blocks.push([start, match.index + match[0].length]);
  }
  const result = [];
  let offset = 0;
  let line = 1;
  for (const [start, end] of blocks) {
    for (let k = offset; k < start; k++) if (text.charCodeAt(k) === 10) line++;
    offset = start;
    result.push([`${source}:${line}`, text.slice(start, end)]);
  }
  return result;
}

export function hasTemplateExpression(root) {
  for (const node of root.iter()) {
    for (const [key, value] of node.attrib) {
      if ((value.includes('{{') || ['viewBox', 'stroke-width'].includes(localName(key))) && EXPRESSION.test(value)) return true;
    }
    if (localName(node.tag) !== 'style' && EXPRESSION.test(node.text || '')) return true;
    if (EXPRESSION.test(node.tail || '')) return true;
  }
  return false;
}

export function hasUnparsedTemplateExpression(raw) {
  const stripLiterals = (m) => m.replace(QUOTED_ATTRIBUTE, (attr) => (attr.includes('{{') ? attr : '""'));
  let markup = raw.replace(new RegExp(INLINE_LITERAL.source, INLINE_LITERAL.flags), '');
  markup = markup.replace(new RegExp(INLINE_TAG.source, INLINE_TAG.flags), stripLiterals);
  return EXPRESSION.test(markup) || VUE_BINDING.test(markup);
}

export function checkAuditSafety(root) {
  for (const node of root.iter()) {
    const tag = localName(node.tag);
    if (['script', 'foreignobject'].includes(tag.toLowerCase())) throw new ValueError(`unsafe SVG element: ${tag}`);
    for (const [key, value] of node.attrib) {
      if (['href', 'xlinkHref'].includes(localName(key)) && EXTERNAL_SCHEME.test(value)) {
        throw new ValueError(`external SVG href on ${tag}: ${value}`);
      }
      if (EXTERNAL_URL.test(value)) throw new ValueError(`external SVG url() on ${tag}`);
    }
    if (tag === 'style' && EXTERNAL_URL.test(node.text || '')) throw new ValueError('external SVG url() in style');
  }
}

export function cssValue(value, suffix = '') {
  let number = value.trim().toLowerCase();
  if (suffix && number.endsWith(suffix)) number = number.slice(0, -suffix.length);
  if (CSS_NUMBER_FULL.test(number)) {
    const parsed = Number(number);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function colorParts(match) {
  const parts = match[2].trim().split(/[\s,/]+/);
  if (match[1].startsWith('hsl')) parts[0] = parts[0].replace(HUE_UNIT, '');
  if ((parts.length === 3 || parts.length === 4) && parts.every((part) => cssValue(part, '%') !== null)) return parts;
  return [];
}

export function isWhite(value) {
  if (WHITE.has(value)) return true;
  const match = FUNCTIONAL_COLOR.exec(value);
  const parts = match ? colorParts(match) : [];
  if (!parts.length || (parts.length === 4 && cssValue(parts[3], '%') <= 0)) return false;
  if (match[1].startsWith('rgb')) {
    return parts.slice(0, 3).every((part) => cssValue(part, '%') === (part.endsWith('%') ? 100 : 255));
  }
  return parts[2].endsWith('%') && cssValue(parts[2], '%') === 100;
}

export function paintProperties(node) {
  const properties = new Map();
  for (const key of PRESENTATION_PROPERTIES) if (node.attrib.has(key)) properties.set(key, node.attrib.get(key).trim());
  for (const declaration of (node.get('style', '') || '').split(';')) {
    const idx = declaration.indexOf(':');
    const name = (idx < 0 ? declaration : declaration.slice(0, idx)).trim().toLowerCase();
    const raw = idx < 0 ? '' : declaration.slice(idx + 1);
    if (PRESENTATION_PROPERTIES.has(name)) {
      let value = raw.trim();
      if (value.endsWith('!important')) value = value.slice(0, -'!important'.length);
      properties.set(name, value.trim());
    }
  }
  return properties;
}

export function inspectPaint(root, source, findings = null) {
  const widths = new Set();
  const seenWhite = new Map(); // declaration node -> Set(key)
  let hasFill = false;
  let hasStroke = false;
  const pending = [[root, new Map(), true, false]];
  while (pending.length) {
    const [node, inherited, visibleIn, inMaskIn] = pending.pop();
    const tag = localName(node.tag);
    const inMaskOrClip = inMaskIn || tag === 'mask' || tag === 'clipPath';
    const properties = paintProperties(node);
    const visible = visibleIn && !NON_RENDERING.has(tag) && cssValue(properties.get('opacity') ?? '1', '%') !== 0;
    const paint = new Map(inherited);
    for (const key of PAINT_PROPERTIES) {
      if (properties.has(key) && properties.get(key).toLowerCase() !== 'inherit') paint.set(key, [node, properties.get(key)]);
    }
    if (findings !== null && !inMaskOrClip) {
      for (const key of ['fill', 'stroke']) {
        const value = properties.get(key) ?? '';
        const color = value.toLowerCase();
        const match = FUNCTIONAL_COLOR.exec(color);
        if (NAMED_COLORS.has(color) || HEX_COLOR.test(color) || (match && colorParts(match).length)) {
          findings.push({ code: 'hardcoded-color', source, element: tag, attribute: key, value });
        }
      }
    }
    if (visible && INK.has(tag)) {
      for (const [key, dflt] of [['fill', 'black'], ['stroke', 'none']]) {
        if (key === 'fill' && tag === 'line') continue;
        const [declaration, value] = paint.get(key) ?? [node, dflt];
        if (['none', 'transparent'].includes(value.toLowerCase()) || cssValue((paint.get(`${key}-opacity`) ?? [null, '1'])[1], '%') === 0) continue;
        if (key === 'stroke') {
          const width = cssValue((paint.get('stroke-width') ?? [null, '1'])[1], 'px');
          if (width === 0) continue;
          hasStroke = true;
          if (width !== null && width > 0) widths.add(width);
        } else {
          hasFill = true;
        }
        if (findings !== null && !(seenWhite.get(declaration)?.has(key)) && isWhite(value.toLowerCase())) {
          if (!seenWhite.has(declaration)) seenWhite.set(declaration, new Set());
          seenWhite.get(declaration).add(key);
          findings.push({ code: 'opaque-white-cutout', source, attribute: key, element: localName(declaration.tag), value });
        }
      }
    }
    for (let k = node.children.length - 1; k >= 0; k--) pending.push([node.children[k], paint, visible, inMaskOrClip]);
  }
  let paintMode = 'none';
  if (hasStroke) paintMode = hasFill ? 'mixed' : 'stroke';
  else if (hasFill) paintMode = 'fill';
  return [[...widths].sort((a, b) => a - b), paintMode];
}

export function inspectIds(root, source, inline, ids, findings) {
  const found = new Set();
  for (const node of root.iter()) {
    const ident = node.get('id');
    if (ident === null) continue;
    const tag = localName(node.tag);
    if ((inline && node === root) || SVG_ID_ELEMENTS.has(tag)) findings.push({ code: 'svg-id', source, element: tag, id: ident });
    if (!found.has(ident)) {
      if (!ids.has(ident)) ids.set(ident, []);
      ids.get(ident).push(source);
      found.add(ident);
    }
  }
}

export function readAuditInputs(p, report) {
  let raw;
  try {
    raw = readText(p);
  } catch (exc) {
    if (!isExpected(exc)) throw exc;
    report.errors.push({ source: String(p), message: exc.message });
    return [];
  }
  if (SVG_SUFFIXES.has(pySuffix(p).toLowerCase())) return [[String(p), raw, false]];
  return extractInlineSvgs(p, raw).map(([source, svg]) => [source, svg, true]);
}

export function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function auditSvg(source, raw, inline, group, report, ids) {
  const { skipped, errors } = report;
  const findings = group === 'target' ? report.findings : null;
  let root;
  let grid;
  try {
    root = parseAuditSvg(raw, inline);
    if (root.tag !== 'svg' && root.tag !== `{${NS}}svg`) throw new ValueError('root must be an SVG element');
    if (findings !== null) checkAuditSafety(root);
    if (inline && hasTemplateExpression(root)) {
      skipped.push({ source, reason: 'dynamic JSX/template expression' });
      return;
    }
    grid = parseViewBox(root.get('viewBox'));
    if (findings !== null) requireDrawing(root);
  } catch (exc) {
    if (exc instanceof ParseError) {
      if (inline && hasUnparsedTemplateExpression(raw)) skipped.push({ source, reason: 'dynamic JSX/template expression' });
      else errors.push({ source, message: `broken SVG XML: ${exc.message}` });
      return;
    }
    if (exc instanceof ValueError) {
      errors.push({ source, message: exc.message });
      return;
    }
    throw exc;
  }
  if (findings !== null) inspectIds(root, source, inline, ids, findings);
  const [widths, paintMode] = inspectPaint(root, source, findings);
  const useSize = report.use_size;
  const effective = widths.length && useSize !== null ? (median(widths) / grid[3]) * useSize : null;
  report.inspected.push({
    source, kind: inline ? 'inline' : 'svg', group, viewBox: grid,
    stroke_widths: widths, effective_stroke_px: effective && Number.isFinite(effective) ? effective : null,
    paint_mode: paintMode,
  });
}

export function compareAuditRows(rows, findings) {
  const hostStrokes = rows.filter((r) => r.group === 'neighbor' && r.effective_stroke_px !== null).map((r) => r.effective_stroke_px);
  const allStrokes = rows.filter((r) => r.effective_stroke_px !== null).map((r) => r.effective_stroke_px);
  if (!hostStrokes.length && allStrokes.length < 2) return;
  const reference = median(hostStrokes.length ? hostStrokes : allStrokes);
  for (const row of rows) {
    const effective = row.effective_stroke_px;
    if (row.group === 'neighbor' || effective === null) continue;
    const ratio = effective / reference;
    if (ratio < 0.85 || ratio > 1.15) {
      findings.push({ code: 'stroke-weight-outlier', source: row.source, effective_stroke_px: effective, reference_stroke_px: reference, ratio });
    }
  }
}

export function auditPaths(inputs, { useSize = null, neighbors = [], strict = false } = {}) {
  const report = { ok: true, strict, use_size: useSize, inspected: [], skipped: [], errors: [], findings: [] };
  const discoveryErrors = [];
  const ids = new Map();
  const [hosts, targets] = groupedPaths(inputs, neighbors, new Set([...SVG_SUFFIXES, ...INLINE_SUFFIXES]), discoveryErrors);
  for (const message of discoveryErrors) report.errors.push({ message });
  for (const [group, paths] of [['neighbor', hosts], ['target', targets]]) {
    for (const p of paths) {
      for (const [source, raw, inline] of readAuditInputs(p, report)) auditSvg(source, raw, inline, group, report, ids);
    }
  }
  const { findings } = report;
  for (const [ident, sources] of ids) {
    if (sources.length > 1) findings.push({ code: 'duplicate-svg-id', id: ident, sources });
  }
  compareAuditRows(report.inspected, findings);
  report.ok = !report.errors.length && (!strict || !findings.length);
  return report;
}

// ---------------------------------------------------------------------------
// Command line (argparse-compatible behaviour)
// ---------------------------------------------------------------------------

const PROG = 'icon-tool.mjs';
const SIZES_HELP = 'Comma-separated diagnostic display sizes';
const FONT_HELP = 'Locally available font stack';
const OUT_HELP = 'New HTML file; existing files are not overwritten';

const USAGE = {
  main: `usage: ${PROG} [-h] [--sizes SIZES] [--font-family FONT_FAMILY]
                     [--out OUT]
                     {check,gallery,audit} ...
`,
  check: `usage: ${PROG} check [-h] [--sizes SIZES] [--font-family FONT_FAMILY]
                           [--out OUT]
                           manifest
`,
  gallery: `usage: ${PROG} gallery [-h] [--sizes SIZES] [--font-family FONT_FAMILY]
                             [--out OUT]
                             [--neighbors NEIGHBORS [NEIGHBORS ...]]
                             [--size SIZE]
                             inputs [inputs ...]
`,
  audit: `usage: ${PROG} audit [-h] [--neighbors NEIGHBORS [NEIGHBORS ...]]
                           [--use-size USE_SIZE] [--strict]
                           inputs [inputs ...]
`,
};

const DISPLAY_HELP = `  --sizes SIZES         ${SIZES_HELP}
  --font-family FONT_FAMILY
                        ${FONT_HELP}
  --out OUT             ${OUT_HELP}
`;
const NEIGHBORS_HELP = `  --neighbors, --baseline NEIGHBORS [NEIGHBORS ...]
                        Host files or directories
`;
const HELP = {
  main: USAGE.main + `
Check an SVG icon registry, render a gallery, or audit SVGs in a codebase.

positional arguments:
  {check,gallery,audit}
    check               Check a version 1 manifest
    gallery             Review a manifest or a set of SVG files
    audit               Audit standalone SVGs and inline SVG blocks

options:
  -h, --help            show this help message and exit
` + DISPLAY_HELP,
  check: USAGE.check + `
positional arguments:
  manifest

options:
  -h, --help            show this help message and exit
` + DISPLAY_HELP,
  gallery: USAGE.gallery + `
positional arguments:
  inputs

options:
  -h, --help            show this help message and exit
` + DISPLAY_HELP + NEIGHBORS_HELP + `  --size SIZE           Initial display size in pixels (1 to 256)
`,
  audit: USAGE.audit + `
positional arguments:
  inputs

options:
  -h, --help            show this help message and exit
` + NEIGHBORS_HELP + `  --use-size USE_SIZE   Compare strokes at this display size in pixels (1 to
                        256)
  --strict              Fail if any advisory findings are reported
`,
};

class ArgError extends Error {
  constructor(parser, message) {
    super(message);
    this.parser = parser;
  }
}
class HelpExit extends Error {
  constructor(parser) {
    super('help');
    this.parser = parser;
  }
}

const DISPLAY_OPTIONS = [
  { flags: ['--sizes'], dest: 'sizes', nargs: 1 },
  { flags: ['--font-family'], dest: 'fontFamily', nargs: 1 },
  { flags: ['--out'], dest: 'out', nargs: 1, convert: (v) => toPath(v) },
];
const NEIGHBOR_OPTION = { flags: ['--neighbors', '--baseline'], dest: 'neighbors', nargs: '+', extend: true, convert: (v) => toPath(v) };

const PARSERS = {
  main: { key: 'main', prog: PROG, options: DISPLAY_OPTIONS, positional: { dest: 'command', nargs: 'parser' }, defaults: () => ({ sizes: DEFAULT_SIZES.join(','), fontFamily: DEFAULT_FONT, out: null }) },
  check: { key: 'check', prog: `${PROG} check`, options: DISPLAY_OPTIONS, positional: { dest: 'manifest', nargs: 1, convert: (v) => toPath(v) }, defaults: () => ({}) },
  gallery: {
    key: 'gallery', prog: `${PROG} gallery`,
    options: [...DISPLAY_OPTIONS, NEIGHBOR_OPTION, { flags: ['--size'], dest: 'size', nargs: 1, convert: (v, flag) => convertNumber(pyIntParse, v, 'int', flag) }],
    positional: { dest: 'inputs', nargs: '+', convert: (v) => toPath(v) }, defaults: () => ({ neighbors: [], size: null }),
  },
  audit: {
    key: 'audit', prog: `${PROG} audit`,
    options: [NEIGHBOR_OPTION, { flags: ['--use-size'], dest: 'useSize', nargs: 1, convert: (v, flag) => convertNumber(pyFloatParse, v, 'float', flag) }, { flags: ['--strict'], dest: 'strict', nargs: 0 }],
    positional: { dest: 'inputs', nargs: '+', convert: (v) => toPath(v) }, defaults: () => ({ neighbors: [], useSize: null, strict: false }),
  },
};

function convertNumber(fn, value, kind, flag) {
  try {
    return fn(value);
  } catch {
    throw new ArgError(null, `argument ${flag}: invalid ${kind} value: ${pyStrRepr(value)}`);
  }
}

const NEGATIVE_NUMBER = /^-(?:\d+(?:_\d+)*|\d*\.\d+)$/;

function matchOption(parser, arg) {
  // Returns {option, explicit} | 'positional' | {unknown: true}
  if (!arg.startsWith('-') || arg === '-') return 'positional';
  const find = (flag) => parser.options.find((o) => o.flags.includes(flag));
  if (arg === '-h' || arg === '--help') return { help: true };
  let option = find(arg);
  if (option) return { option, flag: arg, explicit: null };
  if (arg.includes('=')) {
    const [flag, ...rest] = arg.split('=');
    const explicit = rest.join('=');
    option = find(flag);
    if (option) return { option, flag, explicit };
    if (flag === '--help') return { help: true };
  }
  if (arg.startsWith('--')) {
    const [stem, ...rest] = arg.split('=');
    const candidates = [];
    for (const o of parser.options) for (const f of o.flags) if (f.startsWith(stem)) candidates.push([o, f]);
    if ('--help'.startsWith(stem)) candidates.push([{ help: true }, '--help']);
    if (candidates.length > 1) {
      throw new ArgError(parser, `ambiguous option: ${stem} could match ${candidates.map((c) => c[1]).join(', ')}`);
    }
    if (candidates.length === 1) {
      if (candidates[0][0].help) return { help: true };
      return { option: candidates[0][0], flag: candidates[0][1], explicit: rest.length ? rest.join('=') : null };
    }
  }
  if (NEGATIVE_NUMBER.test(arg)) return 'positional';
  if (arg.includes(' ')) return 'positional';
  return { unknown: true };
}

function applyValue(parser, ns, option, values, flag) {
  const convert = option.convert || ((v) => v);
  if (option.nargs === 0) {
    ns[option.dest] = true;
    return;
  }
  const converted = values.map((v) => convert(v, flag));
  if (option.extend) ns[option.dest] = [...(ns[option.dest] || []), ...converted];
  else ns[option.dest] = converted[0];
}

function parseKnown(parser, args) {
  const ns = parser.defaults();
  const extras = [];
  const classified = [];
  let afterDashes = false;
  const items = [];
  for (const arg of args) {
    if (afterDashes) { items.push({ arg, kind: 'A' }); continue; }
    if (arg === '--') { afterDashes = true; items.push({ arg, kind: '-' }); continue; }
    try {
      const m = matchOption(parser, arg);
      items.push(m === 'positional' ? { arg, kind: 'A' } : { arg, kind: 'O', m });
    } catch (e) {
      if (e instanceof ArgError && !e.parser) e.parser = parser;
      throw e;
    }
  }
  classified.push(...items);
  let positionalDone = false;
  const positional = parser.positional;
  let k = 0;
  const wrap = (fn) => {
    try {
      return fn();
    } catch (e) {
      if (e instanceof ArgError && !e.parser) e.parser = parser;
      throw e;
    }
  };
  while (k < classified.length) {
    const item = classified[k];
    if (item.kind === '-') { k++; continue; }
    if (item.kind === 'A') {
      if (positionalDone) { extras.push(item.arg); k++; continue; }
      if (positional.nargs === 'parser') {
        const name = item.arg;
        const rest = classified.slice(k + 1).filter((x) => !(x.kind === '-' && false)).map((x) => x.arg);
        if (!['check', 'gallery', 'audit'].includes(name)) {
          throw new ArgError(parser, `argument command: invalid choice: ${pyStrRepr(name)} (choose from 'check', 'gallery', 'audit')`);
        }
        ns.command = name;
        const sub = PARSERS[name];
        const [subNs, subExtras] = parseKnown(sub, rest);
        Object.assign(ns, subNs);
        extras.push(...subExtras);
        positionalDone = true;
        k = classified.length;
        break;
      }
      // contiguous block of positionals
      const block = [];
      while (k < classified.length && (classified[k].kind === 'A' || classified[k].kind === '-')) {
        if (classified[k].kind === 'A') block.push(classified[k].arg);
        k++;
      }
      if (positional.nargs === 1) {
        wrap(() => { ns[positional.dest] = positional.convert(block[0]); });
        extras.push(...block.slice(1));
      } else {
        wrap(() => { ns[positional.dest] = block.map(positional.convert); });
      }
      positionalDone = true;
      continue;
    }
    const { m } = item;
    if (m.help) throw new HelpExit(parser);
    if (m.unknown) { extras.push(item.arg); k++; continue; }
    const { option, flag, explicit } = m;
    const label = option.flags.join('/');
    if (option.nargs === 0) {
      if (explicit !== null) throw new ArgError(parser, `argument ${label}: ignored explicit argument ${pyStrRepr(explicit)}`);
      applyValue(parser, ns, option, [], flag);
      k++;
      continue;
    }
    let values;
    if (explicit !== null) {
      values = [explicit];
      k++;
    } else {
      values = [];
      let j = k + 1;
      while (j < classified.length && classified[j].kind === 'A') {
        values.push(classified[j].arg);
        j++;
        if (option.nargs === 1) break;
      }
      if (!values.length) {
        throw new ArgError(parser, `argument ${label}: expected ${option.nargs === '+' ? 'at least one' : 'one'} argument`);
      }
      k = j;
    }
    wrap(() => {
      try {
        applyValue(parser, ns, option, values, label);
      } catch (e) {
        if (e instanceof ArgError) e.message = e.message.replace(/^argument [^:]+:/, `argument ${label}:`);
        throw e;
      }
    });
  }
  if (!positionalDone) {
    throw new ArgError(parser, `the following arguments are required: ${positional.dest}`);
  }
  return [ns, extras];
}

export function parseArgs(argv) {
  const [ns, extras] = parseKnown(PARSERS.main, argv);
  if (extras.length) throw new ArgError(PARSERS.main, `unrecognized arguments: ${extras.join(' ')}`);
  return ns;
}

function writeOutput(io, text) {
  io.stdout(text);
}

/** Run the CLI with the given arguments. Returns the exit status (0, 1, or 2 for usage errors). */
export function main(argv = process.argv.slice(2), io = null) {
  const out = io || { stdout: (s) => process.stdout.write(s), stderr: (s) => process.stderr.write(s) };
  const usageError = (parser, message) => {
    out.stderr(USAGE[parser.key] + `${parser.prog}: error: ${message}\n`);
    return 2;
  };
  let args;
  try {
    args = parseArgs(argv);
  } catch (e) {
    if (e instanceof HelpExit) {
      out.stdout(HELP[e.parser.key]);
      return 0;
    }
    if (e instanceof ArgError) return usageError(e.parser || PARSERS.main, e.message);
    throw e;
  }
  const cmd = args.command;
  if (cmd === 'audit') {
    if (args.useSize !== null && !(args.useSize >= 1 && args.useSize <= MAX_DISPLAY_SIZE)) {
      return usageError(PARSERS.audit, 'use size must be between 1 and 256');
    }
    const result = auditPaths(args.inputs, { useSize: args.useSize, neighbors: args.neighbors, strict: args.strict });
    writeOutput(out, dumps(result) + '\n');
    return result.ok ? 0 : 1;
  }
  let sizes;
  try {
    sizes = [...new Set(args.sizes.split(',').map(pyIntParse))];
    if (!sizes.length || Math.min(...sizes) <= 0 || Math.max(...sizes) > MAX_DISPLAY_SIZE) throw new ValueError('sizes must be between 1 and 256');
  } catch (e) {
    if (e instanceof ValueError) return usageError(PARSERS.main, e.message);
    throw e;
  }
  let errors;
  let rows;
  let initialSize = null;
  if (cmd === 'check') {
    [errors, rows] = inspect(args.manifest);
  } else {
    initialSize = args.size;
    if (initialSize !== null) {
      if (!(initialSize >= 1 && initialSize <= MAX_DISPLAY_SIZE)) return usageError(PARSERS.gallery, 'size must be between 1 and 256');
      if (!sizes.includes(initialSize)) sizes = [...sizes, initialSize].sort((a, b) => a - b);
    } else if (pySuffix(args.inputs[0]).toLowerCase() !== '.json') {
      initialSize = sizes.includes(24) ? 24 : sizes[0];
    }
    [errors, rows] = galleryInputs(args.inputs, args.neighbors);
  }
  if (!errors.length && cmd === 'gallery') {
    if (args.out === null) {
      errors.push('gallery requires --out');
    } else {
      try {
        const output = gallery(rows, sizes, args.fontFamily, { initialSize, grouped: args.neighbors.length > 0 });
        let fd;
        try {
          fd = fs.openSync(args.out, 'wx');
        } catch (e) {
          throw osError(e, args.out);
        }
        try {
          fs.writeSync(fd, output);
        } finally {
          fs.closeSync(fd);
        }
      } catch (e) {
        if (!isExpected(e)) throw e;
        errors.push(e.message);
      }
    }
  }
  writeOutput(out, dumps({ ok: !errors.length, variants: rows.length, errors }) + '\n');
  return errors.length ? 1 : 0;
}

/** Run the CLI without touching process streams or exiting. Returns { code, stdout, stderr }. */
export function run(argv = []) {
  let stdout = '';
  let stderr = '';
  const code = main(argv, { stdout: (s) => { stdout += s; }, stderr: (s) => { stderr += s; } });
  return { code, stdout, stderr };
}

function isDirectRun() {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isDirectRun()) {
  process.exitCode = main(process.argv.slice(2));
}
