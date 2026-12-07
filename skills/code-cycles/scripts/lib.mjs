// code-cycles — dependency graph, cycles, hub nodes and layer rules for PHP and C#.
// Pure functions only: no file system access here, so the tests can exercise them directly.
// No external dependency. Node 18 or later.

// ─── Source stripping ────────────────────────────────────────────────────────
// Replace comments and string literals with spaces. Line breaks stay, so line numbers stay valid.

function blank(text) {
  return text.replace(/[^\n]/g, ' ');
}

export function stripPhp(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  // Skip inline HTML before the first `<?php`; it never declares types.
  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (c === '/' && d === '/') {
      const end = src.indexOf('\n', i);
      const stop = end === -1 ? n : end;
      out += blank(src.slice(i, stop));
      i = stop;
    } else if (c === '#' && d !== '[') {
      const end = src.indexOf('\n', i);
      const stop = end === -1 ? n : end;
      out += blank(src.slice(i, stop));
      i = stop;
    } else if (c === '/' && d === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end === -1 ? n : end + 2;
      out += blank(src.slice(i, stop));
      i = stop;
    } else if (c === '<' && src.startsWith('<<<', i)) {
      // Heredoc / nowdoc: <<<ID, <<<"ID", <<<'ID'
      const m = /^<<<\s*(["']?)([A-Za-z_][A-Za-z0-9_]*)\1/.exec(src.slice(i, i + 80));
      if (!m) { out += c; i++; continue; }
      const id = m[2];
      const re = new RegExp(`\\n[ \\t]*${id}\\b`, 'g');
      re.lastIndex = i + m[0].length;
      const hit = re.exec(src);
      const stop = hit ? hit.index + hit[0].length : n;
      out += blank(src.slice(i, stop));
      i = stop;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== c) { if (src[j] === '\\') j++; j++; }
      const stop = Math.min(j + 1, n);
      out += blank(src.slice(i, stop));
      i = stop;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

export function stripCs(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (c === '/' && d === '/') {
      const end = src.indexOf('\n', i);
      const stop = end === -1 ? n : end;
      out += blank(src.slice(i, stop));
      i = stop;
    } else if (c === '/' && d === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end === -1 ? n : end + 2;
      out += blank(src.slice(i, stop));
      i = stop;
    } else if (src.startsWith('"""', i)) {
      // Raw string literal (C# 11)
      const end = src.indexOf('"""', i + 3);
      const stop = end === -1 ? n : end + 3;
      out += blank(src.slice(i, stop));
      i = stop;
    } else if ((c === '@' && d === '"') || (c === '$' && d === '@' && src[i + 2] === '"') || (c === '@' && d === '$' && src[i + 2] === '"')) {
      // Verbatim string: "" escapes a quote
      let j = src.indexOf('"', i) + 1;
      while (j < n) {
        if (src[j] === '"' && src[j + 1] === '"') { j += 2; continue; }
        if (src[j] === '"') break;
        j++;
      }
      const stop = Math.min(j + 1, n);
      out += blank(src.slice(i, stop));
      i = stop;
    } else if (c === '"' || (c === '$' && d === '"')) {
      let j = src.indexOf('"', i) + 1;
      while (j < n && src[j] !== '"' && src[j] !== '\n') { if (src[j] === '\\') j++; j++; }
      const stop = Math.min(j + 1, n);
      out += blank(src.slice(i, stop));
      i = stop;
    } else if (c === "'") {
      // Char literal: 'a', '\n', '\''
      const m = /^'(?:\\.|[^'\\\n]){1,8}'/.exec(src.slice(i, i + 12));
      if (m) { out += blank(m[0]); i += m[0].length; } else { out += c; i++; }
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

/** Returns index → 1-based line, in O(log n) per call. */
export function lineIndex(text) {
  const starts = [0];
  for (let k = 0; k < text.length; k++) if (text.charCodeAt(k) === 10) starts.push(k + 1);
  return index => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= index) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  };
}

// ─── PHP parsing ─────────────────────────────────────────────────────────────

const PHP_TYPE_RE = /\b(?:abstract\s+|final\s+|readonly\s+)*(class|interface|trait|enum)\s+([A-Za-z_][A-Za-z0-9_]*)/g;
const PHP_KEYWORDS = new Set(['self', 'static', 'parent', 'true', 'false', 'null', 'array', 'string', 'int', 'float', 'bool', 'mixed', 'void', 'never', 'object', 'iterable', 'callable']);

/** Parse one PHP file. Returns { namespace, types: [{name, fqn, line}], imports: Map alias→fqn, code }. */
export function parsePhp(src) {
  const code = stripPhp(src);
  const lineAt = lineIndex(code);
  const nsMatch = /\bnamespace\s+([A-Za-z_][A-Za-z0-9_\\]*)\s*[;{]/.exec(code);
  const namespace = nsMatch ? nsMatch[1].replace(/^\\/, '') : '';
  const types = [];
  for (const m of code.matchAll(PHP_TYPE_RE)) {
    // Skip `X::class` and `new class` (anonymous classes).
    const before = code.slice(Math.max(0, m.index - 4), m.index);
    if (/::\s*$/.test(before) || /\bnew\s+$/.test(code.slice(Math.max(0, m.index - 6), m.index))) continue;
    types.push({ name: m[2], fqn: namespace ? `${namespace}\\${m[2]}` : m[2], line: lineAt(m.index), kind: m[1], at: m.index });
  }
  const imports = new Map();
  // Top-level `use` statements only: they appear before the first type declaration.
  const head = code.slice(0, types.length ? types[0].at : code.length);
  for (const m of head.matchAll(/\buse\s+(?!function\b|const\b)([^;]+);/g)) {
    const body = m[1].trim();
    const group = /^([A-Za-z0-9_\\]+)\\\{([^}]*)\}$/.exec(body.replace(/\s+/g, ' ').replace(/\s*\\\s*\{/, '\\{'));
    const entries = group
      ? group[2].split(',').map(s => s.trim()).filter(Boolean).map(s => `${group[1]}\\${s}`)
      : body.split(',').map(s => s.trim()).filter(Boolean);
    for (const entry of entries) {
      const parts = entry.split(/\s+as\s+/i);
      const fqn = parts[0].trim().replace(/^\\/, '');
      const alias = (parts[1] || fqn.split('\\').pop()).trim();
      if (fqn) imports.set(alias, { fqn, line: lineAt(m.index) });
    }
  }
  return { namespace, types, imports, code, lineAt };
}

/** References from a parsed PHP file to known FQNs. Returns [{to, line}] (first line per target). */
export function phpReferences(parsed, known) {
  const refs = new Map();
  const add = (fqn, line) => { if (known.has(fqn) && !refs.has(fqn)) refs.set(fqn, line); };
  const { namespace, imports, lineAt } = parsed;
  // An import counts only when its name is used in the code: blank the top-level `use` statements,
  // so an import kept only for a docblock `{@see X}` (or an unused import) creates no edge.
  const headEnd = parsed.types.length ? parsed.types[0].at : parsed.code.length;
  const code = parsed.code.slice(0, headEnd).replace(/\buse\s+(?!function\b|const\b)[^;]+;/g, s => s.replace(/[^\n]/g, ' ')) + parsed.code.slice(headEnd);
  // Fully qualified or qualified names: \A\B\C, A\B\C, Alias\Sub\C
  for (const m of code.matchAll(/(\\?[A-Za-z_][A-Za-z0-9_]*(?:\\[A-Za-z_][A-Za-z0-9_]*)+)/g)) {
    const raw = m[1];
    if (/\bnamespace\s+$/.test(code.slice(Math.max(0, m.index - 12), m.index))) continue;
    if (/\buse\s+$/.test(code.slice(Math.max(0, m.index - 6), m.index))) continue;
    let fqn;
    if (raw.startsWith('\\')) fqn = raw.slice(1);
    else {
      const first = raw.split('\\')[0];
      fqn = imports.has(first) ? imports.get(first).fqn + raw.slice(first.length) : (namespace ? `${namespace}\\${raw}` : raw);
    }
    add(fqn, lineAt(m.index));
  }
  // Unqualified names: same namespace or imported alias.
  for (const m of code.matchAll(/(?<![\\$\w>:])([A-Z][A-Za-z0-9_]*)\b/g)) {
    const name = m[1];
    if (PHP_KEYWORDS.has(name.toLowerCase())) continue;
    if (code[m.index + name.length] === '\\') continue; // head of a qualified name, handled above
    const line = lineAt(m.index);
    if (imports.has(name)) add(imports.get(name).fqn, line);
    else if (namespace) add(`${namespace}\\${name}`, line);
    else add(name, line);
  }
  for (const t of parsed.types) refs.delete(t.fqn);
  return [...refs].map(([to, line]) => ({ to, line }));
}

// ─── C# parsing ──────────────────────────────────────────────────────────────

const CS_TYPE_RE = /\b(class|interface|struct|record|enum)\s+(?:class\s+|struct\s+)?([A-Za-z_][A-Za-z0-9_]*)/g;

/** Parse one C# file. Returns { namespaces, types, usings, aliases, code }. */
export function parseCs(src) {
  const code = stripCs(src);
  const lineAt = lineIndex(code);
  // Namespace spans: file-scoped (`namespace X;`) or block (`namespace X { … }`).
  const spans = [];
  for (const m of code.matchAll(/\bnamespace\s+([A-Za-z_][A-Za-z0-9_.]*)\s*([;{])/g)) {
    if (m[2] === ';') { spans.push({ name: m[1], start: m.index, end: code.length }); continue; }
    let depth = 0;
    let j = m.index + m[0].length - 1;
    for (; j < code.length; j++) {
      if (code[j] === '{') depth++;
      else if (code[j] === '}') { depth--; if (depth === 0) break; }
    }
    spans.push({ name: m[1], start: m.index, end: j });
  }
  const nsAt = index => {
    // Innermost span wins; nested block namespaces join with a dot.
    const hits = spans.filter(s => s.start <= index && index <= s.end).sort((a, b) => a.start - b.start);
    return hits.map(s => s.name).join('.');
  };
  const types = [];
  for (const m of code.matchAll(CS_TYPE_RE)) {
    if (m[1] === 'class' && /\bwhere\s+[A-Za-z_][A-Za-z0-9_]*\s*:\s*$/.test(code.slice(Math.max(0, m.index - 60), m.index))) continue; // `where T : class`
    const ns = nsAt(m.index);
    types.push({ name: m[2], fqn: ns ? `${ns}.${m[2]}` : m[2], namespace: ns, line: lineAt(m.index), kind: m[1] });
  }
  const usings = [];
  const aliases = new Map();
  for (const m of code.matchAll(/\b(?:global\s+)?using\s+(static\s+)?([A-Za-z_][A-Za-z0-9_]*\s*=\s*)?([A-Za-z_][A-Za-z0-9_.]*)\s*;/g)) {
    const line = lineAt(m.index);
    if (m[2]) aliases.set(m[2].replace(/\s*=\s*$/, '').trim(), { fqn: m[3], line });
    else if (m[1]) usings.push({ ns: m[3], line, isStatic: true });
    else usings.push({ ns: m[3], line, isStatic: false });
  }
  return { namespaces: [...new Set(spans.map(s => s.name))], types, usings, aliases, code, nsAt, lineAt };
}

/** References from a parsed C# file to known FQNs. `known` maps short name → [fqn]. */
export function csReferences(parsed, knownFqns, byShortName) {
  const refs = new Map();
  const add = (fqn, line) => { if (knownFqns.has(fqn) && !refs.has(fqn)) refs.set(fqn, line); };
  const { code, usings, aliases, lineAt } = parsed;
  for (const [, a] of aliases) add(a.fqn, a.line);
  for (const u of usings) if (u.isStatic) add(u.ns, u.line);
  const own = new Set(parsed.types.map(t => t.fqn));
  for (const m of code.matchAll(/(?<![\w.])([A-Z][A-Za-z0-9_]*(?:\.[A-Z][A-Za-z0-9_]*)*)\b/g)) {
    const raw = m[1];
    if (/\b(?:namespace|using)\s+(?:static\s+)?$/.test(code.slice(Math.max(0, m.index - 20), m.index))) continue;
    const line = lineAt(m.index);
    if (knownFqns.has(raw)) { add(raw, line); continue; }
    const first = raw.split('.')[0];
    if (aliases.has(first)) { add(aliases.get(first).fqn + raw.slice(first.length), line); continue; }
    const name = raw.split('.').pop();
    const candidates = byShortName.get(name);
    if (!candidates) continue;
    const ns = parsed.nsAt(m.index);
    const scopes = [];
    const segs = ns ? ns.split('.') : [];
    for (let k = segs.length; k >= 0; k--) scopes.push(segs.slice(0, k).join('.'));
    for (const u of usings) if (!u.isStatic) scopes.push(u.ns);
    const qualifier = raw.includes('.') ? raw.slice(0, raw.lastIndexOf('.')) : '';
    for (const scope of scopes) {
      const fqn = [scope, qualifier, name].filter(Boolean).join('.');
      if (knownFqns.has(fqn)) { add(fqn, line); break; }
    }
  }
  for (const f of own) refs.delete(f);
  return [...refs].map(([to, line]) => ({ to, line }));
}

/** ProjectReference entries of a .csproj (relative paths, `\` normalised to `/`). */
export function csprojReferences(xml) {
  return [...xml.matchAll(/<ProjectReference\s+Include\s*=\s*"([^"]+)"/g)].map(m => m[1].replace(/\\/g, '/'));
}

// ─── Graph algorithms ────────────────────────────────────────────────────────

/** Build adjacency from edges [{from,to}]. Self edges are dropped. */
export function adjacency(nodes, edges) {
  const adj = new Map(nodes.map(n => [n, new Set()]));
  for (const e of edges) {
    if (e.from === e.to) continue;
    if (!adj.has(e.from)) adj.set(e.from, new Set());
    if (!adj.has(e.to)) adj.set(e.to, new Set());
    adj.get(e.from).add(e.to);
  }
  return adj;
}

/** Tarjan strongly connected components, iterative (no stack overflow on large graphs). Returns SCCs of size ≥ 2, sorted. */
export function tarjan(adj) {
  let index = 0;
  const idx = new Map();
  const low = new Map();
  const onStack = new Set();
  const stack = [];
  const sccs = [];
  for (const root of [...adj.keys()].sort()) {
    if (idx.has(root)) continue;
    const work = [[root, [...adj.get(root)].sort(), 0]];
    idx.set(root, index); low.set(root, index); index++;
    stack.push(root); onStack.add(root);
    while (work.length) {
      const frame = work[work.length - 1];
      const [v, succ] = frame;
      if (frame[2] < succ.length) {
        const w = succ[frame[2]++];
        if (!idx.has(w)) {
          idx.set(w, index); low.set(w, index); index++;
          stack.push(w); onStack.add(w);
          work.push([w, [...(adj.get(w) || [])].sort(), 0]);
        } else if (onStack.has(w)) {
          low.set(v, Math.min(low.get(v), idx.get(w)));
        }
      } else {
        work.pop();
        if (work.length) {
          const parent = work[work.length - 1][0];
          low.set(parent, Math.min(low.get(parent), low.get(v)));
        }
        if (low.get(v) === idx.get(v)) {
          const comp = [];
          let w;
          do { w = stack.pop(); onStack.delete(w); comp.push(w); } while (w !== v);
          if (comp.length > 1) sccs.push(comp.sort());
        }
      }
    }
  }
  return sccs.sort((a, b) => b.length - a.length || a[0].localeCompare(b[0]));
}

/** Shortest cycle inside one SCC, as a closed path [a, b, …, a]. */
export function shortestCycle(adj, members) {
  const inside = new Set(members);
  let best = null;
  for (const start of members) {
    const prev = new Map([[start, null]]);
    const queue = [start];
    let found = null;
    while (queue.length && !found) {
      const v = queue.shift();
      for (const w of [...(adj.get(v) || [])].sort()) {
        if (!inside.has(w)) continue;
        if (w === start) { found = v; break; }
        if (!prev.has(w)) { prev.set(w, v); queue.push(w); }
      }
    }
    if (!found) continue;
    const path = [];
    for (let v = found; v !== null; v = prev.get(v)) path.unshift(v);
    path.push(start);
    if (!best || path.length < best.length) best = path;
    if (best.length === 3) break; // a ↔ b: cannot be shorter
  }
  return best || [...members, members[0]];
}

/** fan-in, fan-out and instability (Martin) per node. */
export function metrics(adj) {
  const fanIn = new Map([...adj.keys()].map(k => [k, 0]));
  for (const [, outs] of adj) for (const w of outs) fanIn.set(w, (fanIn.get(w) || 0) + 1);
  const out = new Map();
  for (const [v, outs] of adj) {
    const ca = fanIn.get(v) || 0;
    const ce = outs.size;
    out.set(v, { fanIn: ca, fanOut: ce, instability: ca + ce === 0 ? 0 : +(ce / (ca + ce)).toFixed(2) });
  }
  return out;
}

function percentile(values, p) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))];
}

/** Hub ("god") nodes: high fan-in AND high fan-out. Threshold: max(minDegree, 90th percentile). */
export function hubs(m, { minDegree = 5, limit = 15 } = {}) {
  const ins = [...m.values()].map(x => x.fanIn);
  const outs = [...m.values()].map(x => x.fanOut);
  const tIn = Math.max(minDegree, percentile(ins, 0.9));
  const tOut = Math.max(minDegree, percentile(outs, 0.9));
  return [...m]
    .filter(([, x]) => x.fanIn >= tIn && x.fanOut >= tOut)
    .map(([id, x]) => ({ id, ...x, degree: x.fanIn + x.fanOut }))
    .sort((a, b) => b.degree - a.degree || a.id.localeCompare(b.id))
    .slice(0, limit);
}

// ─── Aggregation ─────────────────────────────────────────────────────────────

/** Namespace of a type FQN, optionally truncated to `depth` segments. */
export function groupOf(fqn, sep, depth) {
  const parts = fqn.split(sep);
  parts.pop();
  const ns = parts.length ? parts : ['(global)'];
  return depth ? ns.slice(0, depth).join(sep) : ns.join(sep);
}

/** Aggregate type edges to group edges, keeping a count and one sample type edge per group pair. */
export function aggregate(edges, sep, depth) {
  const map = new Map();
  for (const e of edges) {
    const a = groupOf(e.from, sep, depth);
    const b = groupOf(e.to, sep, depth);
    if (a === b) continue;
    const key = `${a}\u0000${b}`;
    if (!map.has(key)) map.set(key, { from: a, to: b, count: 0, sample: e });
    map.get(key).count++;
  }
  return [...map.values()];
}

// ─── Layer rules ─────────────────────────────────────────────────────────────

export const DEFAULT_RULES = {
  php: {
    layers: [
      { name: 'http', match: '\\\\Http\\\\' },
      { name: 'console', match: '\\\\Console\\\\' },
      { name: 'models', match: '\\\\Models\\\\' },
      { name: 'domain', match: '\\\\Domain\\\\' },
      { name: 'infrastructure', match: '\\\\Infrastructure\\\\' },
    ],
    forbidden: [
      { from: 'models', to: 'http', reason: 'A model must not depend on the HTTP layer (controllers, requests, resources).' },
      { from: 'models', to: 'console', reason: 'A model must not depend on console commands.' },
      { from: 'domain', to: 'http', reason: 'The domain must not depend on the HTTP layer.' },
      { from: 'domain', to: 'infrastructure', reason: 'The domain must not depend on infrastructure.' },
    ],
  },
  cs: {
    layers: [
      { name: 'domain', match: '(^|\\.)(Domain|Core)(\\.|$)' },
      { name: 'application', match: '(^|\\.)Application(\\.|$)' },
      { name: 'infrastructure', match: '(^|\\.)(Infrastructure|Persistence|Data)(\\.|$)' },
      { name: 'presentation', match: '(^|\\.)(Api|Web|WebApi|Controllers|Presentation)(\\.|$)' },
    ],
    forbidden: [
      { from: 'domain', to: 'application', reason: 'The domain must not depend on the application layer.' },
      { from: 'domain', to: 'infrastructure', reason: 'The domain must not depend on infrastructure.' },
      { from: 'domain', to: 'presentation', reason: 'The domain must not depend on the presentation layer.' },
      { from: 'application', to: 'infrastructure', reason: 'The application layer must depend on abstractions, not on infrastructure.' },
      { from: 'application', to: 'presentation', reason: 'The application layer must not depend on the presentation layer.' },
    ],
  },
};

export function layerOf(fqn, layers) {
  for (const l of layers) if (new RegExp(l.match).test(fqn)) return l.name;
  return null;
}

/** Type-level edges that break a forbidden layer rule. */
export function layerViolations(edges, rules) {
  const out = [];
  if (!rules?.layers?.length || !rules?.forbidden?.length) return out;
  const forbidden = new Map(rules.forbidden.map(r => [`${r.from}>${r.to}`, r]));
  for (const e of edges) {
    const a = layerOf(e.from, rules.layers);
    const b = layerOf(e.to, rules.layers);
    if (!a || !b || a === b) continue;
    const rule = forbidden.get(`${a}>${b}`);
    if (rule) out.push({ ...e, fromLayer: a, toLayer: b, reason: rule.reason });
  }
  return out.sort((x, y) => x.from.localeCompare(y.from) || x.to.localeCompare(y.to));
}

// ─── Framework conventions ───────────────────────────────────────────────────
// Some loops are imposed by a framework and are not design debt. They stay visible, but apart.

export const CONVENTIONS = [
  {
    id: 'filament-resource-pages', lang: 'php',
    label: 'Filament Resource ↔ Pages (getPages() and $resource)',
    test: members => members.every(x => /\\Filament\\(?:.*\\)?Resources(?:\\|$)/.test(x)),
  },
  {
    id: 'eloquent-relations', lang: 'php',
    label: 'Eloquent relations between models (hasMany / belongsTo)',
    test: members => members.every(x => /\\Models\\[A-Za-z0-9_]+$/.test(x)),
  },
  {
    id: 'laravel-model-wiring', lang: 'php',
    label: 'Laravel model ↔ observer / factory (#[ObservedBy], HasFactory / newFactory())',
    test: members => members.every(x => /\\(?:Models|Observers)(?:\\|$)|^Database\\Factories(?:\\|$)/.test(x))
      && members.some(x => /\\Observers(?:\\|$)|^Database\\Factories(?:\\|$)/.test(x)),
  },
  {
    id: 'ef-navigation', lang: 'cs',
    label: 'Entity Framework navigation properties between entities',
    test: members => members.every(x => /\.(?:Entities|Models)\.[A-Za-z0-9_]+$/.test(x)),
  },
];

/** Convention id for a cycle whose members all match one known framework pattern, else null. */
export function conventionOf(members, lang) {
  const hit = CONVENTIONS.find(c => c.lang === lang && c.test(members));
  return hit ? hit.id : null;
}

// ─── Baseline ────────────────────────────────────────────────────────────────

export const cycleKey = members => [...members].sort().join(' | ');
export const violationKey = v => `${v.from} -> ${v.to}`;

export function markNew(items, keyFn, known) {
  if (!known) return items.map(x => ({ ...x, isNew: null }));
  const set = new Set(known);
  return items.map(x => ({ ...x, isNew: !set.has(keyFn(x)) }));
}
