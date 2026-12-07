// Tests for code-cycles. Run: node --test skills/code-cycles/scripts/test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  parsePhp, phpReferences, parseCs, csReferences, stripPhp, stripCs,
  adjacency, tarjan, shortestCycle, metrics, hubs, layerViolations, DEFAULT_RULES, markNew, cycleKey,
} from '../lib.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const cli = path.join(here, '..', 'code-cycles.mjs');
const fixture = name => path.join(here, 'fixtures', name);

function run(root, extra = []) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'code-cycles-'));
  const res = spawnSync(process.execPath, [cli, root, '--out', out, '--json', ...extra], { encoding: 'utf8' });
  const graph = fs.existsSync(path.join(out, 'graph.json')) ? JSON.parse(fs.readFileSync(path.join(out, 'graph.json'), 'utf8')) : null;
  return { res, out, graph, summary: res.stdout ? JSON.parse(res.stdout) : null };
}

// ─── Stripping ───────────────────────────────────────────────────────────────

test('stripPhp removes comments and strings but keeps lines and attributes', () => {
  const src = "<?php\n// App\\X\n$a = 'App\\Y';\n#[Attr]\n/* App\\Z */ $b;\n";
  const out = stripPhp(src);
  assert.equal(out.split('\n').length, src.split('\n').length);
  assert.ok(!out.includes('App\\X') && !out.includes('App\\Y') && !out.includes('App\\Z'));
  assert.ok(out.includes('#[Attr]'));
});

test('stripCs removes verbatim, interpolated and raw strings', () => {
  const out = stripCs('var a = @"x ""Foo"" y"; var b = $"{Bar}"; var c = """Baz"""; var d = \'q\'; Keep k;');
  assert.ok(!/Foo|Bar|Baz/.test(out));
  assert.ok(out.includes('Keep k;'));
});

// ─── Parsing ─────────────────────────────────────────────────────────────────

test('parsePhp reads namespace, grouped use and aliases', () => {
  const p = parsePhp(fs.readFileSync(path.join(fixture('php-cycle'), 'app/Models/Order.php'), 'utf8'));
  assert.equal(p.namespace, 'App\\Models');
  assert.deepEqual(p.types.map(t => t.fqn), ['App\\Models\\Order']);
  assert.equal(p.imports.get('PriceService').fqn, 'App\\Services\\PriceService');
  assert.equal(p.imports.get('Tax').fqn, 'App\\Services\\TaxService');
  assert.ok(!p.imports.has('FakeService'), 'a commented use must be ignored');
});

test('phpReferences ignores strings and comments, resolves aliases', () => {
  const p = parsePhp(fs.readFileSync(path.join(fixture('php-cycle'), 'app/Models/Order.php'), 'utf8'));
  const known = new Set(['App\\Services\\PriceService', 'App\\Services\\TaxService', 'App\\Http\\Controllers\\OrderController', 'App\\Models\\Order']);
  const refs = phpReferences(p, known).map(r => r.to).sort();
  assert.deepEqual(refs, ['App\\Services\\PriceService', 'App\\Services\\TaxService']);
});

test('parseCs reads file-scoped and block namespaces, aliases and partial types', () => {
  const p = parseCs('using X = A.B.C;\nnamespace One { public partial class P {} namespace Two { class Q {} } }\n');
  assert.deepEqual(p.types.map(t => t.fqn), ['One.P', 'One.Two.Q']);
  assert.equal(p.aliases.get('X').fqn, 'A.B.C');
  const g = parseCs('namespace Shop.Domain;\nclass Order<T> where T : class {}\n');
  assert.deepEqual(g.types.map(t => t.fqn), ['Shop.Domain.Order'], '`where T : class` is not a type');
});

test('csReferences resolves using, parent namespaces and qualified names', () => {
  const known = new Set(['Shop.Domain.Order', 'Shop.Infrastructure.OrderRepository']);
  const byShort = new Map([['Order', ['Shop.Domain.Order']], ['OrderRepository', ['Shop.Infrastructure.OrderRepository']]]);
  const p = parseCs(fs.readFileSync(path.join(fixture('cs-cycle'), 'Shop.Api/OrdersController.cs'), 'utf8'));
  assert.deepEqual(csReferences(p, known, byShort).map(r => r.to).sort(), ['Shop.Domain.Order', 'Shop.Infrastructure.OrderRepository']);
});

// ─── Graph algorithms ────────────────────────────────────────────────────────

test('tarjan finds every strongly connected component and only those', () => {
  const adj = adjacency(['a', 'b', 'c', 'd', 'e'], [
    { from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'c', to: 'a' },
    { from: 'c', to: 'd' }, { from: 'd', to: 'e' }, { from: 'e', to: 'd' }, { from: 'a', to: 'a' },
  ]);
  assert.deepEqual(tarjan(adj), [['a', 'b', 'c'], ['d', 'e']]);
  assert.deepEqual(tarjan(adjacency(['x', 'y'], [{ from: 'x', to: 'y' }])), []);
});

test('tarjan stays iterative on a long chain (no stack overflow)', () => {
  const n = 20000;
  const nodes = Array.from({ length: n }, (_, i) => `n${i}`);
  const edges = nodes.slice(1).map((v, i) => ({ from: nodes[i], to: v }));
  edges.push({ from: nodes[n - 1], to: nodes[0] });
  assert.equal(tarjan(adjacency(nodes, edges))[0].length, n);
});

test('shortestCycle returns a closed loop inside the component', () => {
  const adj = adjacency(['a', 'b', 'c'], [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'c', to: 'a' }, { from: 'b', to: 'a' }]);
  const p = shortestCycle(adj, ['a', 'b', 'c']);
  assert.equal(p.length, 3);
  assert.equal(p[0], p[p.length - 1]);
});

test('metrics and hubs flag nodes with high fan-in and fan-out', () => {
  const edges = [];
  for (let i = 0; i < 6; i++) { edges.push({ from: `in${i}`, to: 'hub' }); edges.push({ from: 'hub', to: `out${i}` }); }
  const m = metrics(adjacency([], edges));
  assert.deepEqual(m.get('hub'), { fanIn: 6, fanOut: 6, instability: 0.5 });
  assert.deepEqual(hubs(m).map(h => h.id), ['hub']);
});

test('layerViolations applies the default Laravel and .NET rules', () => {
  const php = layerViolations([{ from: 'App\\Models\\User', to: 'App\\Http\\Controllers\\X', file: 'f', line: 1 }], DEFAULT_RULES.php);
  assert.equal(php.length, 1);
  assert.equal(php[0].fromLayer, 'models');
  const ok = layerViolations([{ from: 'App\\Http\\Controllers\\X', to: 'App\\Models\\User' }], DEFAULT_RULES.php);
  assert.equal(ok.length, 0);
  const cs = layerViolations([{ from: 'Shop.Domain.Order', to: 'Shop.Infrastructure.Repo' }], DEFAULT_RULES.cs);
  assert.equal(cs[0]?.toLayer, 'infrastructure');
});

test('markNew compares with a baseline', () => {
  const items = markNew([{ members: ['b', 'a'] }, { members: ['c', 'd'] }], x => cycleKey(x.members), ['a | b']);
  assert.deepEqual(items.map(x => x.isNew), [false, true]);
});

// ─── End to end ──────────────────────────────────────────────────────────────

test('CLI on the PHP fixture finds the Models ↔ Services cycle and the model → HTTP violation', () => {
  const { res, graph, out } = run(fixture('php-cycle'));
  assert.equal(res.status, 0, res.stderr);
  assert.equal(graph.language, 'php');
  // Invoice (Models) -> OrderController (Http) -> Order (Models) closes a real loop through Http.
  assert.deepEqual(graph.namespaceCycles.map(c => c.members), [['App\\Http\\Controllers', 'App\\Models', 'App\\Services']]);
  assert.deepEqual(graph.typeCycles.map(c => c.members), [['App\\Models\\Order', 'App\\Services\\PriceService']]);
  assert.deepEqual(graph.violations.map(v => `${v.from}>${v.to}`), ['App\\Models\\Invoice>App\\Http\\Controllers\\OrderController']);
  for (const f of ['report.md', 'findings.sarif', 'architecture.json']) assert.ok(fs.existsSync(path.join(out, f)), f);
  const sarif = JSON.parse(fs.readFileSync(path.join(out, 'findings.sarif'), 'utf8'));
  assert.equal(sarif.version, '2.1.0');
  assert.ok(sarif.runs[0].results.some(r => r.ruleId === 'code-cycles/namespace-cycle'));
  const arch = JSON.parse(fs.readFileSync(path.join(out, 'architecture.json'), 'utf8'));
  assert.equal(arch.diagram_type, 'architecture');
  assert.ok(arch.connections.some(c => c.label === 'cycle'));
});

test('CLI on a clean PHP project reports no cycle', () => {
  const { res, graph } = run(fixture('php-clean'));
  assert.equal(res.status, 0, res.stderr);
  assert.equal(graph.namespaceCycles.length, 0);
  assert.equal(graph.typeCycles.length, 0);
});

test('CLI on the C# fixture finds namespace, project and layer problems', () => {
  const { res, graph } = run(fixture('cs-cycle'));
  assert.equal(res.status, 0, res.stderr);
  assert.equal(graph.language, 'cs');
  assert.deepEqual(graph.namespaceCycles.map(c => c.members), [['Shop.Domain', 'Shop.Infrastructure']]);
  assert.deepEqual(graph.projectCycles.map(c => c.members), [['Shop.Domain', 'Shop.Infrastructure']]);
  assert.deepEqual(graph.violations.map(v => `${v.from}>${v.to}`), ['Shop.Domain.Order>Shop.Infrastructure.OrderRepository']);
});

test('baseline: --fail-on-new exits 1 only for a new cycle', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'code-cycles-base-'));
  const baseline = path.join(dir, 'baseline.json');
  assert.equal(run(fixture('php-cycle'), ['--write-baseline', baseline]).res.status, 0);
  assert.equal(run(fixture('php-cycle'), ['--baseline', baseline, '--fail-on-new']).res.status, 0);
  fs.writeFileSync(baseline, JSON.stringify({ namespaceCycles: [], typeCycles: [], violations: [] }));
  const again = run(fixture('php-cycle'), ['--baseline', baseline, '--fail-on-new']);
  assert.equal(again.res.status, 1);
  assert.ok(again.summary.newFindings > 0);
});

test('CLI rejects a folder without PHP or C# with a readable message', () => {
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'code-cycles-empty-'));
  const res = spawnSync(process.execPath, [cli, empty], { encoding: 'utf8' });
  assert.equal(res.status, 2);
  assert.match(res.stderr, /cannot run.*No PHP or C# source/s);
});

test('conventionOf separates framework loops from design debt', async () => {
  const { conventionOf } = await import('../lib.mjs');
  assert.equal(conventionOf(['App\\Filament\\Resources\\GameResource', 'App\\Filament\\Resources\\GameResource\\Pages\\CreateGame'], 'php'), 'filament-resource-pages');
  assert.equal(conventionOf(['App\\Models\\Game', 'App\\Models\\Table'], 'php'), 'eloquent-relations');
  assert.equal(conventionOf(['App\\Models\\Order', 'App\\Services\\PriceService'], 'php'), null);
  assert.equal(conventionOf(['Shop.Entities.Order', 'Shop.Entities.Line'], 'cs'), 'ef-navigation');
  assert.equal(conventionOf(['App\\Modules\\Recruitment\\Models\\Job', 'App\\Modules\\Recruitment\\Observers\\JobObserver'], 'php'), 'laravel-model-wiring');
  assert.equal(conventionOf(['App\\Modules\\Wizard\\Models', 'Database\\Factories\\Modules\\Wizard'], 'php'), 'laravel-model-wiring');
  assert.equal(conventionOf(['App\\Modules\\Recruitment\\Models', 'App\\Modules\\Recruitment\\Observers', 'Database\\Factories'], 'php'), 'laravel-model-wiring');
  assert.equal(conventionOf(['App\\Models', 'App\\Services'], 'php'), null);
});

test('phpReferences counts an import only when the code uses it (not for a docblock {@see})', () => {
  const src = [
    '<?php',
    'namespace App\\Support;',
    'use App\\Database\\Seeder;',
    'use App\\Services\\Theme;',
    '/** Kept in sync with {@see Seeder}. */',
    'final class Registry',
    '{',
    '    public function style() { return Theme::DEFAULT; }',
    '}',
  ].join('\n');
  const p = parsePhp(src);
  const known = new Set(['App\\Database\\Seeder', 'App\\Services\\Theme']);
  const refs = phpReferences(p, known);
  assert.deepEqual(refs.map(r => r.to), ['App\\Services\\Theme']);
  assert.equal(refs[0].line, 8, 'the evidence line is the use in code, not the import line');
});
