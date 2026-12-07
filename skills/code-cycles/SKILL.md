---
name: code-cycles
description: "Finds the loops (dependency cycles), the central nodes, and the layer violations in PHP (Laravel) and C# (.NET) code, which archify does not analyze. Dependency-free Node script, read-only: graph of types and namespaces, Tarjan algorithm, fan-in/fan-out, Laravel and .NET layer rules, framework-imposed loops (Filament, Eloquent, Entity Framework) classified apart, baseline to report only new cycles. Produces a Markdown report, a graph.json, a SARIF file that archify can import, and an architecture diagram that archify renders. Auto-invoke on: PHP dependency cycle, Laravel circular dependency, loop between namespaces, C# coupling, model that depends on a controller, Domain that depends on Infrastructure, circular references between .NET projects, backend central nodes, code-cycles. For TypeScript (React, Angular), use archify."
model: claude-sonnet-5-5
user-invocable: true
argument-hint: "[project path] [--lang php|cs] [--depth N] [--baseline <file>]"
type: specialized
priority: high
scope: backend
dependencies: []
conflicts: []
---

# Code Cycles — Loops and central nodes in PHP and C#

Archify does not analyze PHP or C#. This skill fills that gap for the two backend languages:
**PHP (Laravel)** and **C# (.NET)**. React and Angular (TypeScript) stay with archify.

It answers three questions:

1. **Where are the loops?** Groups of namespaces (or types, or .NET projects) that depend on each
   other in a circle.
2. **What are the central nodes?** Namespaces with high incoming **and** outgoing coupling. A change
   there breaks many things.
3. **Which dependencies go the wrong way?** A model that calls a controller. A Domain that depends on
   Infrastructure.

Integration decision: [ADR 0082](../../docs/adr/0082-archify-and-code-cycles.md).

## Optional input (orchestratable)

When `archify`, `team-dev` (`--cycles`, `--audit` Phase A.5, `--full` Phase C) or `architecture-agent`
invokes this skill, it receives these values directly: the path, the language, the output folder, and,
in Phase C, the baseline path. Without context, ask for the project path in one sentence. **Skip
memorization**: nothing is persisted outside the project. **Conditional persistence**: output goes to
`<project>/.archify/code-cycles-<timestamp>/`. Write a consolidated report only if the caller asks for
it.

## Command

```bash
node ~/.claude/skills/code-cycles/scripts/code-cycles.mjs <project> --locale en
```

| Option | Effect |
| --- | --- |
| `--lang auto\|php\|cs` | language (default: the most represented) |
| `--depth N` | group the namespaces on their first N segments ("module" view) |
| `--out <folder>` | output folder |
| `--config <file>` | layer rules and options (default: `<project>/code-cycles.config.json` if it exists) |
| `--write-baseline <f>` / `--baseline <f>` | freeze the current state / mark only the new items |
| `--fail-on-new` | exit code 1 if a cycle or a violation is new compared to the baseline |
| `--max-nodes N` | nodes of the diagram (default 12; above that, the layout needs a repair) |
| `--json` | JSON summary on the standard output |

The script never writes to the code. Excluded: `vendor/`, `node_modules/`, `bin/`, `obj/`, `storage/`,
`bootstrap/`, `public/`, `tests/`, migrations, `*.test.*`. Exit codes: 0 done, 1 new problems with
`--fail-on-new`, 2 invalid input (readable message on the error output).

## What the script reads

- **PHP**: `namespace`, `use` (grouped, aliases), qualified names (`\App\X`), short names of the same
  namespace. Comments and strings are ignored. `#[...]` attributes are kept. A `use` counts only when
  the code uses the imported name. An import kept for a docblock (`{@see X}`) or an unused import
  makes no edge. The evidence line is the line of use, not the import line.
- **C#**: `namespace` (block and file-scoped), `using` (aliases, `static`, `global`), qualified names,
  merged partial types. Also the graph of the `ProjectReference` entries in the `.csproj` files.

## Outputs

| File | Content |
| --- | --- |
| `report.md` | summary, namespace cycles with evidence (`file:line`), project cycles, violations, central nodes, type cycles, convention loops, Mermaid diagram |
| `graph.json` | nodes (fan-in, fan-out, instability), edges, cycles, violations |
| `findings.sarif` | SARIF 2.1.0, importable in archify (`external.sources`, format `sarif`) |
| `architecture.json` | archify architecture diagram candidate (cycles highlighted) |

Render the diagram (if archify is installed; see the `archify` skill for consent and the network
variables):

```bash
cd <output-folder>
ARCHIFY_UPDATE_CHECK_DISABLED=1 ARCHIFY_UPDATE_NOTICE_DISABLED=1 \
  node ~/.claude/vendor/archify/archify/bin/archify.mjs finalize architecture architecture.json architecture.html --quality standard --json
```

## Convention loops (framework)

The framework imposes some loops. They are not debt. A Filament resource and its pages reference each
other. Two Eloquent models are linked by `hasMany` / `belongsTo`. A model and its observer
(`#[ObservedBy]`) or its factory (`HasFactory`) reference each other. Two Entity Framework entities have
navigation properties. The report lists these loops apart. They do not count as cycles and they do not
trigger `--fail-on-new`. `"conventions": false` in the config puts them back.

## Layer rules

By default:

- **Laravel**: a model depends on neither `Http` nor `Console`. `Domain` depends on neither `Http` nor
  `Infrastructure`.
- **.NET**: `Domain`/`Core` depends on none of `Application`, `Infrastructure`, and the presentation
  (`Api`, `Web`, `Controllers`). `Application` depends on neither `Infrastructure` nor the
  presentation.

Override in `code-cycles.config.json` (regular expressions on the full type name):

```json
{
  "depth": 3,
  "conventions": true,
  "rules": {
    "layers": [ { "name": "http", "match": "\\\\Http\\\\" }, { "name": "models", "match": "\\\\Models\\\\" } ],
    "forbidden": [ { "from": "models", "to": "http", "reason": "A model does not depend on the HTTP layer." } ]
  }
}
```

## Workflow

1. **Run** on the folder that holds `composer.json` (Laravel) or the solution (.NET). Monorepo: one
   service at a time.
2. **Check** each retained cycle and violation. Open the evidence line (rule "Verification of agent
   findings"). The analysis is textual. A name collision can create a false edge. The dependencies that
   go through the container, the facades, the strings, or reflection are not seen.
3. **Report**: the namespace cycles first (the most costly), then the violations, then the central
   nodes. For each cycle, propose the cheapest break: move the shared part to a lower namespace,
   introduce an interface that the caller owns, or replace the direct call with an event.
4. **Change nothing** without approval. After a fix: run again, and run the tests until green
   (`fix-until-green`).

## ⚠️ Fallback

Node absent: say it and stop (no reliable analysis without the script). Archify absent: everything
works except the HTML rendering of the diagram. Use the Mermaid block of `report.md`. TypeScript
project: call the Skill tool with `archify`.
