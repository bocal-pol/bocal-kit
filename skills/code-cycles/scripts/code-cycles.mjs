#!/usr/bin/env node
// code-cycles — find dependency cycles (loops), hub nodes and layer violations in PHP and C# code.
// Read-only on the analysed project, except the output folder. No external dependency. Node 18 or later.
//
// Usage:
//   node code-cycles.mjs <root> [--lang auto|php|cs] [--depth N] [--out <dir>] [--config <file>]
//                        [--baseline <file>] [--write-baseline <file>] [--fail-on-new]
//                        [--locale en|fr] [--max-nodes N] [--json]
//
// Exit codes: 0 = done · 1 = new cycles or violations with --fail-on-new · 2 = usage or input error.

import fs from 'node:fs';
import path from 'node:path';
import {
  parsePhp, phpReferences, parseCs, csReferences, csprojReferences,
  adjacency, tarjan, shortestCycle, metrics, hubs, aggregate, groupOf,
  DEFAULT_RULES, layerViolations, cycleKey, violationKey, markNew, conventionOf, CONVENTIONS,
} from './lib.mjs';

const VERSION = '1.0.0';
const SKIP_DIRS = new Set([
  'vendor', 'node_modules', 'bin', 'obj', 'storage', '.git', '.svn', '.idea', '.vs', '.vscode',
  'dist', 'build', 'public', 'tests', 'test', 'Tests', 'Test', '.archify', 'bootstrap',
  'TestResults', 'coverage', '.claude', 'migrations', 'Migrations',
]);

// ─── Arguments ───────────────────────────────────────────────────────────────

function parseArgs(argv) {
  const opts = { lang: 'auto', depth: 0, locale: 'en', maxNodes: 12, failOnNew: false, json: false };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => { if (i + 1 >= argv.length) fail(`Missing value after ${a}.`); return argv[++i]; };
    if (a === '--lang') opts.lang = next();
    else if (a === '--depth') opts.depth = Number(next());
    else if (a === '--out') opts.out = next();
    else if (a === '--config') opts.config = next();
    else if (a === '--baseline') opts.baseline = next();
    else if (a === '--write-baseline') opts.writeBaseline = next();
    else if (a === '--fail-on-new') opts.failOnNew = true;
    else if (a === '--locale') opts.locale = next();
    else if (a === '--max-nodes') opts.maxNodes = Number(next());
    else if (a === '--json') opts.json = true;
    else if (a === '--version') { console.log(VERSION); process.exit(0); }
    else if (a === '-h' || a === '--help') { usage(); process.exit(0); }
    else if (a.startsWith('--')) fail(`Unknown option ${a}.`);
    else rest.push(a);
  }
  if (rest.length !== 1) fail('Give exactly one project root.');
  opts.root = path.resolve(rest[0]);
  if (!['auto', 'php', 'cs'].includes(opts.lang)) fail('--lang must be auto, php or cs.');
  if (!['en', 'fr'].includes(opts.locale)) fail('--locale must be en or fr.');
  if (!Number.isInteger(opts.depth) || opts.depth < 0) fail('--depth must be a positive integer.');
  return opts;
}

function usage() {
  console.log('Usage: node code-cycles.mjs <root> [--lang auto|php|cs] [--depth N] [--out <dir>] [--config <file>]\n' +
    '       [--baseline <file>] [--write-baseline <file>] [--fail-on-new] [--locale en|fr] [--max-nodes N] [--json]');
}

function fail(message) {
  console.error(`code-cycles: cannot run. ${message} Run with --help to see the options.`);
  process.exit(2);
}

// ─── Files ───────────────────────────────────────────────────────────────────

function walk(root, exts) {
  const out = [];
  const stack = [root];
  while (stack.length) {
    const dir = stack.pop();
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      if (e.isSymbolicLink()) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) stack.push(full); continue; }
      if (/\.test\./i.test(e.name) || /Tests?\.(php|cs)$/.test(e.name)) continue;
      if (exts.some(x => e.name.endsWith(x))) out.push(full);
    }
  }
  return out.sort();
}

const rel = (root, file) => path.relative(root, file).split(path.sep).join('/');

function read(file) {
  try { return fs.readFileSync(file, 'utf8'); } catch { return ''; }
}

function detectLang(root) {
  const php = walk(root, ['.php']).length;
  const cs = walk(root, ['.cs']).length;
  if (!php && !cs) fail(`No PHP or C# source found under ${root}. For TypeScript, use the archify skill.`);
  return php >= cs ? 'php' : 'cs';
}

// ─── Graph building ──────────────────────────────────────────────────────────

function buildPhp(root) {
  const files = walk(root, ['.php']);
  const parsed = files.map(f => ({ file: rel(root, f), p: parsePhp(read(f)) }));
  const owner = new Map();
  for (const { file, p } of parsed) for (const t of p.types) if (!owner.has(t.fqn)) owner.set(t.fqn, { file, line: t.line });
  const known = new Set(owner.keys());
  const edges = [];
  for (const { file, p } of parsed) {
    if (!p.types.length) continue;
    const from = p.types[0].fqn; // one primary type per file (PSR-4)
    for (const r of phpReferences(p, known)) edges.push({ from, to: r.to, file, line: r.line });
  }
  return { sep: '\\', files: files.length, types: owner, edges, projects: null };
}

function buildCs(root) {
  const files = walk(root, ['.cs']);
  const parsed = files.map(f => ({ file: rel(root, f), p: parseCs(read(f)) }));
  const owner = new Map();
  const byShort = new Map();
  for (const { file, p } of parsed) for (const t of p.types) {
    if (!owner.has(t.fqn)) owner.set(t.fqn, { file, line: t.line }); // partial classes merge
    if (!byShort.has(t.name)) byShort.set(t.name, []);
    byShort.get(t.name).push(t.fqn);
  }
  const known = new Set(owner.keys());
  const edges = [];
  for (const { file, p } of parsed) {
    if (!p.types.length) continue;
    const from = p.types[0].fqn;
    for (const r of csReferences(p, known, byShort)) edges.push({ from, to: r.to, file, line: r.line });
  }
  // Project graph from .csproj ProjectReference.
  const csprojs = walk(root, ['.csproj']);
  const projEdges = [];
  for (const proj of csprojs) {
    const name = path.basename(proj, '.csproj');
    for (const ref of csprojReferences(read(proj))) {
      projEdges.push({ from: name, to: path.basename(ref, '.csproj'), file: rel(root, proj), line: 1 });
    }
  }
  return {
    sep: '.', files: files.length, types: owner, edges,
    projects: csprojs.length ? { nodes: csprojs.map(p => path.basename(p, '.csproj')), edges: projEdges } : null,
  };
}

function analyse(nodes, edges) {
  const adj = adjacency(nodes, edges);
  const sccs = tarjan(adj);
  const cycles = sccs.map((members, i) => ({ id: i + 1, members, path: shortestCycle(adj, members) }));
  const m = metrics(adj);
  return { adj, cycles, metrics: m, hubs: hubs(m) };
}

// ─── Config and baseline ─────────────────────────────────────────────────────

function loadJson(file, what) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { fail(`The ${what} file ${file} is not readable JSON (${e.code || 'syntax error'}). Fix or remove it.`); }
}

function rulesFor(lang, config) {
  const base = DEFAULT_RULES[lang];
  if (!config?.rules) return base;
  return { layers: config.rules.layers || base.layers, forbidden: config.rules.forbidden || base.forbidden };
}

// ─── Text ────────────────────────────────────────────────────────────────────

const T = {
  en: {
    title: 'Dependency cycles and hub nodes', root: 'Root', lang: 'Language', files: 'Source files', types: 'Types',
    edges: 'Type dependencies', groupLevel: 'Group level', full: 'full namespace', segments: 'first {n} segments',
    summary: 'Summary', groupCycles: 'Namespace cycles', typeCycles: 'Type cycles', violations: 'Layer violations',
    hubs: 'Hub nodes', projCycles: 'Project reference cycles', none: 'None.', newTag: '**NEW**',
    members: 'members', path: 'Shortest loop', sample: 'Evidence',
    hubHead: '| Node | Fan-in | Fan-out | Instability |', why: 'Why it matters',
    whyText: 'A cycle forces the modules in it to change, build and test together. Break it by moving the shared part to a lower module, or by an interface owned by the caller (dependency inversion).',
    largest: 'largest {n}', more: '… and {n} more (see graph.json).', limits: 'Limits',
    limitsText: 'Static text analysis: references through strings, containers, facades, reflection or dynamic calls are not seen. A reported edge can be a false positive in rare name collisions. Check the evidence line before you change code.',
    newOnly: 'New compared with the baseline', count: 'refs',
    convTitle: 'Expected loops (framework conventions)', convIntro: 'These loops come from a framework pattern. They are not counted as design debt and do not fail --fail-on-new. Disable with "conventions": false in code-cycles.config.json.',
  },
  fr: {
    title: 'Cycles de dépendances et nœuds centraux', root: 'Racine', lang: 'Langage', files: 'Fichiers source', types: 'Types',
    edges: 'Dépendances entre types', groupLevel: 'Niveau de regroupement', full: 'namespace complet', segments: '{n} premiers segments',
    summary: 'Synthèse', groupCycles: 'Cycles entre namespaces', typeCycles: 'Cycles entre types', violations: 'Violations de couches',
    hubs: 'Nœuds centraux', projCycles: 'Cycles de références entre projets', none: 'Aucun.', newTag: '**NOUVEAU**',
    members: 'membres', path: 'Boucle la plus courte', sample: 'Preuve',
    hubHead: '| Nœud | Entrant | Sortant | Instabilité |', why: 'Pourquoi c’est important',
    whyText: 'Un cycle oblige les modules qui le forment à évoluer, compiler et se tester ensemble. On le casse en descendant la partie commune dans un module plus bas, ou par une interface possédée par l’appelant (inversion de dépendance).',
    largest: '{n} plus grands', more: '… et {n} de plus (voir graph.json).', limits: 'Limites',
    limitsText: 'Analyse statique du texte : les références passant par des chaînes, le conteneur, des façades, la réflexion ou des appels dynamiques ne sont pas vues. Une arête peut être un faux positif en cas de collision de noms rare. Vérifier la ligne de preuve avant de modifier le code.',
    newOnly: 'Nouveaux par rapport à la baseline', count: 'réf.',
    convTitle: 'Boucles attendues (conventions du framework)', convIntro: 'Ces boucles viennent d’un motif du framework. Elles ne comptent pas comme dette de conception et ne déclenchent pas --fail-on-new. Les désactiver avec "conventions": false dans code-cycles.config.json.',
  },
};
const fmt = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k]);

// ─── Outputs ─────────────────────────────────────────────────────────────────

function mermaid(groups, groupEdges, cycleNodes, max) {
  const ranked = [...groups.metrics].sort((a, b) => (b[1].fanIn + b[1].fanOut) - (a[1].fanIn + a[1].fanOut));
  const keep = new Set([...cycleNodes].slice(0, max));
  for (const [id] of ranked) { if (keep.size >= max) break; keep.add(id); }
  const ids = new Map([...keep].map((k, i) => [k, `n${i}`]));
  const cycleEdge = new Set();
  for (const c of groups.cycles) for (let i = 0; i < c.path.length - 1; i++) cycleEdge.add(`${c.path[i]}>${c.path[i + 1]}`);
  const lines = ['```mermaid', 'flowchart LR'];
  for (const [k, id] of ids) lines.push(`  ${id}["${k.replace(/\\/g, '\\\\').replace(/"/g, "'")}"]`);
  let n = 0;
  const red = [];
  for (const e of groupEdges) {
    if (!ids.has(e.from) || !ids.has(e.to)) continue;
    lines.push(`  ${ids.get(e.from)} --> ${ids.get(e.to)}`);
    if (cycleEdge.has(`${e.from}>${e.to}`)) red.push(n);
    n++;
  }
  if (red.length) lines.push(`  linkStyle ${red.join(',')} stroke:#d33,stroke-width:2px`);
  lines.push('```');
  return lines.join('\n');
}

function architectureCandidate(groups, groupEdges, cycleNodes, title, max, outName) {
  const ranked = [...groups.metrics].sort((a, b) => (b[1].fanIn + b[1].fanOut) - (a[1].fanIn + a[1].fanOut));
  const keep = new Set([...cycleNodes].slice(0, max));
  for (const [id] of ranked) { if (keep.size >= max) break; keep.add(id); }
  const slug = s => 'n-' + s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
  const ids = new Map();
  for (const k of keep) { let id = slug(k); while ([...ids.values()].includes(id)) id += 'x'; ids.set(k, id); }
  const cycleEdge = new Set();
  for (const c of groups.cycles) for (let i = 0; i < c.path.length - 1; i++) cycleEdge.add(`${c.path[i]}>${c.path[i + 1]}`);
  const short = k => k.split(/[\\.]/).slice(-2).join('.');
  return {
    schema_version: 1,
    diagram_type: 'architecture',
    meta: { title, output: outName, quality_profile: 'standard' },
    layout: { mode: 'auto' },
    components: [...keep].map(k => {
      const m = groups.metrics.get(k) || { fanIn: 0, fanOut: 0 };
      return {
        id: ids.get(k), type: 'backend', label: short(k).slice(0, 40), sublabel: `in ${m.fanIn} · out ${m.fanOut}`,
        ...(cycleNodes.has(k) ? { emphasis: true } : {}),
      };
    }),
    connections: groupEdges.filter(e => keep.has(e.from) && keep.has(e.to)).map((e, i) => ({
      id: `e${i}`, from: ids.get(e.from), to: ids.get(e.to),
      ...(cycleEdge.has(`${e.from}>${e.to}`) ? { label: 'cycle', variant: 'emphasis' } : {}),
    })),
  };
}

function sarif(result, rootUri) {
  const rules = [
    { id: 'code-cycles/namespace-cycle', name: 'NamespaceCycle', shortDescription: { text: 'Dependency cycle between namespaces.' }, defaultConfiguration: { level: 'warning' } },
    { id: 'code-cycles/type-cycle', name: 'TypeCycle', shortDescription: { text: 'Dependency cycle between types.' }, defaultConfiguration: { level: 'note' } },
    { id: 'code-cycles/project-cycle', name: 'ProjectCycle', shortDescription: { text: 'Cycle between project references.' }, defaultConfiguration: { level: 'error' } },
    { id: 'code-cycles/layer-violation', name: 'LayerViolation', shortDescription: { text: 'Dependency against a layer rule.' }, defaultConfiguration: { level: 'warning' } },
    { id: 'code-cycles/hub-node', name: 'HubNode', shortDescription: { text: 'Type group with high fan-in and high fan-out.' }, defaultConfiguration: { level: 'note' } },
  ];
  const loc = (file, line) => ({ physicalLocation: { artifactLocation: { uri: encodeURI(file), uriBaseId: 'SRCROOT' }, region: { startLine: Math.max(1, line || 1) } } });
  const results = [];
  for (const c of result.groups.cycles) {
    const ev = c.evidence[0];
    results.push({ ruleId: 'code-cycles/namespace-cycle', level: 'warning', message: { text: `Namespace cycle (${c.members.length} members): ${c.path.join(' -> ')}` }, locations: ev ? [loc(ev.file, ev.line)] : [], partialFingerprints: { cycle: cycleKey(c.members) } });
  }
  for (const c of result.typeLevel.cycles) {
    const o = result.types.get(c.members[0]);
    results.push({ ruleId: 'code-cycles/type-cycle', level: 'note', message: { text: `Type cycle (${c.members.length} members): ${c.path.join(' -> ')}` }, locations: o ? [loc(o.file, o.line)] : [], partialFingerprints: { cycle: cycleKey(c.members) } });
  }
  for (const c of result.projects?.cycles || []) {
    results.push({ ruleId: 'code-cycles/project-cycle', level: 'error', message: { text: `Project reference cycle: ${c.path.join(' -> ')}` }, partialFingerprints: { cycle: cycleKey(c.members) } });
  }
  for (const v of result.violations) {
    results.push({ ruleId: 'code-cycles/layer-violation', level: 'warning', message: { text: `${v.fromLayer} -> ${v.toLayer}: ${v.from} uses ${v.to}. ${v.reason}` }, locations: [loc(v.file, v.line)], partialFingerprints: { edge: violationKey(v) } });
  }
  for (const c of [...result.groups.conventionCycles, ...result.typeLevel.conventionCycles]) {
    results.push({ ruleId: 'code-cycles/type-cycle', level: 'none', message: { text: `Expected loop (${c.convention}): ${c.path.join(' -> ')}` }, partialFingerprints: { cycle: cycleKey(c.members) }, properties: { convention: c.convention } });
  }
  for (const h of result.groups.hubs) {
    results.push({ ruleId: 'code-cycles/hub-node', level: 'note', message: { text: `Hub node ${h.id}: fan-in ${h.fanIn}, fan-out ${h.fanOut}.` }, partialFingerprints: { node: h.id } });
  }
  return {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [{
      tool: { driver: { name: 'code-cycles', semanticVersion: VERSION, informationUri: 'https://github.com/bocal-pol/bocal-kit', rules } },
      originalUriBaseIds: { SRCROOT: { uri: rootUri } },
      invocations: [{ executionSuccessful: true }],
      results,
    }],
  };
}

function report(r, opts, t) {
  const L = [];
  const newTag = x => (x.isNew ? ` ${t.newTag}` : '');
  L.push(`# ${t.title}`, '');
  L.push(`- ${t.root} : \`${r.rootLabel}\``, `- ${t.lang} : ${r.lang === 'php' ? 'PHP' : 'C#'}`,
    `- ${t.files} : ${r.files} · ${t.types} : ${r.types.size} · ${t.edges} : ${r.edges.length}`,
    `- ${t.groupLevel} : ${opts.depth ? fmt(t.segments, { n: opts.depth }) : t.full}`, '');
  L.push(`## ${t.summary}`, '', '| | |', '| --- | --- |',
    `| ${t.groupCycles} | ${r.groups.cycles.length} |`, `| ${t.typeCycles} | ${r.typeLevel.cycles.length} |`,
    ...(r.projects ? [`| ${t.projCycles} | ${r.projects.cycles.length} |`] : []),
    `| ${t.violations} | ${r.violations.length} |`, `| ${t.hubs} | ${r.groups.hubs.length} |`,
    `| ${t.convTitle} | ${r.groups.conventionCycles.length + r.typeLevel.conventionCycles.length} |`);
  if (r.baselineUsed) {
    const n = [...r.groups.cycles, ...r.typeLevel.cycles, ...r.violations].filter(x => x.isNew).length;
    L.push(`| ${t.newOnly} | ${n} |`);
  }
  L.push('', `> **${t.why}** — ${t.whyText}`, '');

  L.push(`## ${t.groupCycles}`, '');
  if (!r.groups.cycles.length) L.push(t.none, '');
  for (const c of r.groups.cycles) {
    L.push(`### #${c.id} — ${c.members.length} ${t.members}${newTag(c)}`, '', `${t.path} : \`${c.path.join(' → ')}\``, '');
    for (const ev of c.evidence.slice(0, 6)) L.push(`- ${t.sample} : \`${ev.from}\` → \`${ev.to}\` — \`${ev.file}:${ev.line}\` (${ev.count} ${t.count})`);
    L.push('');
  }
  if (r.projects) {
    L.push(`## ${t.projCycles}`, '');
    if (!r.projects.cycles.length) L.push(t.none, '');
    for (const c of r.projects.cycles) L.push(`- \`${c.path.join(' → ')}\``);
    L.push('');
  }
  L.push(`## ${t.violations}`, '');
  if (!r.violations.length) L.push(t.none);
  for (const v of r.violations.slice(0, 40)) L.push(`- **${v.fromLayer} → ${v.toLayer}**${newTag(v)} : \`${v.from}\` → \`${v.to}\` — \`${v.file}:${v.line}\`. ${v.reason}`);
  if (r.violations.length > 40) L.push(fmt(t.more, { n: r.violations.length - 40 }));
  L.push('');
  L.push(`## ${t.hubs}`, '');
  if (!r.groups.hubs.length) L.push(t.none);
  else { L.push(t.hubHead, '| --- | ---: | ---: | ---: |'); for (const h of r.groups.hubs) L.push(`| \`${h.id}\` | ${h.fanIn} | ${h.fanOut} | ${h.instability} |`); }
  L.push('');
  L.push(`## ${t.typeCycles} (${fmt(t.largest, { n: Math.min(10, r.typeLevel.cycles.length) })})`, '');
  if (!r.typeLevel.cycles.length) L.push(t.none);
  for (const c of r.typeLevel.cycles.slice(0, 10)) {
    const o = r.types.get(c.path[0]);
    L.push(`- ${c.members.length} ${t.members}${newTag(c)} : \`${c.path.map(x => x.split(/[\\.]/).pop()).join(' → ')}\`${o ? ` — \`${o.file}:${o.line}\`` : ''}`);
  }
  if (r.typeLevel.cycles.length > 10) L.push(fmt(t.more, { n: r.typeLevel.cycles.length - 10 }));
  L.push('', mermaid(r.groups, r.groupEdges, r.cycleNodes, opts.maxNodes), '');
  const conv = [...r.groups.conventionCycles, ...r.typeLevel.conventionCycles];
  if (conv.length) {
    L.push(`## ${t.convTitle}`, '', t.convIntro, '');
    const byId = new Map();
    for (const c of conv) { if (!byId.has(c.convention)) byId.set(c.convention, []); byId.get(c.convention).push(c); }
    for (const [id, list] of byId) {
      L.push(`- **${CONVENTIONS.find(x => x.id === id).label}** : ${list.length}`);
      for (const c of list.slice(0, 5)) L.push(`  - \`${c.path.map(x => x.split(/[\\.]/).pop()).join(' → ')}\``);
      if (list.length > 5) L.push(`  - ${fmt(t.more, { n: list.length - 5 })}`);
    }
    L.push('');
  }
  L.push(`## ${t.limits}`, '', t.limitsText, '');
  return L.join('\n');
}

// ─── Main ────────────────────────────────────────────────────────────────────

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(opts.root) || !fs.statSync(opts.root).isDirectory()) fail(`The folder ${opts.root} does not exist.`);
  const config = opts.config ? loadJson(opts.config, 'config')
    : fs.existsSync(path.join(opts.root, 'code-cycles.config.json')) ? loadJson(path.join(opts.root, 'code-cycles.config.json'), 'config') : null;
  const lang = opts.lang === 'auto' ? detectLang(opts.root) : opts.lang;
  if (config?.depth && !opts.depth) opts.depth = config.depth;
  const g = lang === 'php' ? buildPhp(opts.root) : buildCs(opts.root);

  const typeLevel = analyse([...g.types.keys()], g.edges);
  const groupEdges = aggregate(g.edges, g.sep, opts.depth);
  const groupNodes = [...new Set([...g.types.keys()].map(k => groupOf(k, g.sep, opts.depth)))];
  const groups = analyse(groupNodes, groupEdges);
  // Evidence per namespace cycle: the type edges behind each cycle step.
  for (const c of groups.cycles) {
    c.evidence = [];
    for (let i = 0; i < c.path.length - 1; i++) {
      const e = groupEdges.find(x => x.from === c.path[i] && x.to === c.path[i + 1]);
      if (e) c.evidence.push({ from: e.sample.from, to: e.sample.to, file: e.sample.file, line: e.sample.line, count: e.count });
    }
  }
  const projects = g.projects ? analyse(g.projects.nodes, g.projects.edges) : null;
  let violations = layerViolations(g.edges, rulesFor(lang, config));

  let baselineUsed = false;
  if (opts.baseline) {
    const b = loadJson(opts.baseline, 'baseline');
    baselineUsed = true;
    groups.cycles = markNew(groups.cycles, c => cycleKey(c.members), b.namespaceCycles || []);
    typeLevel.cycles = markNew(typeLevel.cycles, c => cycleKey(c.members), b.typeCycles || []);
    violations = markNew(violations, violationKey, b.violations || []);
  }

  // Loops imposed by a framework go to their own list: visible, but not counted as design debt.
  const split = level => {
    const useConventions = config?.conventions !== false;
    level.conventionCycles = [];
    const real = [];
    for (const c of level.cycles) {
      const conv = useConventions ? conventionOf(c.members, lang) : null;
      if (conv) level.conventionCycles.push({ ...c, convention: conv, isNew: c.isNew === null ? null : false });
      else real.push(c);
    }
    level.cycles = real.map((c, i) => ({ ...c, id: i + 1 }));
  };
  split(groups);
  split(typeLevel);

  const cycleNodes = new Set(groups.cycles.flatMap(c => c.members));
  const r = {
    lang, rootLabel: path.basename(opts.root), files: g.files, types: g.types, edges: g.edges,
    typeLevel, groups, groupEdges, projects, violations, cycleNodes, baselineUsed,
  };

  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const out = path.resolve(opts.out || path.join(opts.root, '.archify', `code-cycles-${stamp}`));
  fs.mkdirSync(out, { recursive: true });
  const t = T[opts.locale];
  fs.writeFileSync(path.join(out, 'report.md'), report(r, opts, t));
  const graph = {
    tool: 'code-cycles', version: VERSION, language: lang, depth: opts.depth, files: g.files,
    nodes: [...groups.metrics].map(([id, m]) => ({ id, ...m, inCycle: cycleNodes.has(id) })),
    edges: groupEdges.map(e => ({ from: e.from, to: e.to, count: e.count })),
    namespaceCycles: groups.cycles.map(({ id, members, path: p, evidence, isNew }) => ({ id, members, path: p, evidence, isNew })),
    typeCycles: typeLevel.cycles.map(({ id, members, path: p, isNew }) => ({ id, members, path: p, isNew })),
    conventionCycles: [...groups.conventionCycles, ...typeLevel.conventionCycles].map(({ members, path: p, convention }) => ({ members, path: p, convention })),
    projectCycles: projects ? projects.cycles.map(({ members, path: p }) => ({ members, path: p })) : null,
    violations, hubs: groups.hubs,
  };
  fs.writeFileSync(path.join(out, 'graph.json'), JSON.stringify(graph, null, 2));
  const rootUri = 'file:///' + opts.root.split(path.sep).join('/').replace(/^\/+/, '') + '/';
  fs.writeFileSync(path.join(out, 'findings.sarif'), JSON.stringify(sarif(r, rootUri), null, 2));
  const htmlName = 'architecture.html'; // render with: cd <out> && node <archify>/bin/archify.mjs finalize architecture architecture.json architecture.html
  fs.writeFileSync(path.join(out, 'architecture.json'), JSON.stringify(
    architectureCandidate(groups, groupEdges, cycleNodes, `${r.rootLabel} — ${t.title}`, opts.maxNodes, htmlName), null, 2));
  if (opts.writeBaseline) {
    fs.writeFileSync(opts.writeBaseline, JSON.stringify({
      tool: 'code-cycles', version: VERSION, language: lang, depth: opts.depth,
      namespaceCycles: groups.cycles.map(c => cycleKey(c.members)),
      typeCycles: typeLevel.cycles.map(c => cycleKey(c.members)),
      violations: violations.map(violationKey),
    }, null, 2));
  }

  const newCount = [...groups.cycles, ...typeLevel.cycles, ...violations].filter(x => x.isNew).length;
  const summary = {
    out, language: lang, files: g.files, types: g.types.size, namespaceCycles: groups.cycles.length,
    typeCycles: typeLevel.cycles.length, conventionCycles: groups.conventionCycles.length + typeLevel.conventionCycles.length,
    projectCycles: projects ? projects.cycles.length : null,
    violations: violations.length, hubs: groups.hubs.length, newFindings: baselineUsed ? newCount : null,
  };
  console.log(opts.json ? JSON.stringify(summary, null, 2)
    : `code-cycles ${lang}: ${summary.files} files, ${summary.types} types, ${summary.namespaceCycles} namespace cycles, ` +
      `${summary.typeCycles} type cycles, ${summary.conventionCycles} expected framework loops, ${summary.violations} layer violations, ${summary.hubs} hubs → ${out}`);
  if (opts.failOnNew && baselineUsed && newCount > 0) process.exit(1);
}

main();
