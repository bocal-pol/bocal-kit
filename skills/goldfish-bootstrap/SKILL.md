---
name: goldfish-bootstrap
description: "Create, update, and verify contract READMEs (Interface, Invariants, Side Effects) across an existing code tree: leaf packages (Peanuts) and parent indexes (Hay), through read-only scouts that cite [file:symbol] for each entry. Documentation only, no code change, no commit. Triggers on /goldfish-bootstrap <folder>, 'document this existing code', 'contract READMEs per folder'. For an arrival guide use onboarding; for a project map use project-map."
model: claude-sonnet-5-5
user-invocable: true
type: domain
priority: low
scope: cross
dependencies: []
conflicts: []
---

# Goldfish Bootstrap — contract READMEs for existing code

This skill creates, updates, and verifies contract READMEs (`Interface`, `Invariants`,
`Side Effects`): **Peanuts** (leaf package contract) and **Hay** (parent index blueprint). Shared
rules: `~/.claude/skills/goldfish-review/execution-rules.md` (isolation, one orchestration level,
explicit `model`).

**Alternatives**: `onboarding` (arrival guide), `project-map` (repository map). This skill gives one
verified contract per folder, kept up to date.

## Optional input

- `path`: root to process (required; if missing, ask for it).
- `target_filename`: contract file (default `README.md`; for example `CONTRACT.md`, to keep
  hand-written READMEs).

## Constraints

1. **Documentation only**: never write or refactor code. Never run `git add` or `git commit`.
2. Scout status, log, and checkpoint files stay outside the repository (scratchpad). Never use a
   fixed shared path.
3. Format with the [templates](references/templates.md). Use clean Markdown.
4. **One level of subagents only**: the orchestrator launches the scouts directly (5 in parallel at
   most). There is no nested sub-orchestrator. Process large trees in successive batches of
   subtrees. The orchestrator keeps the subtree index (`subtree_index`; see the
   [schema](references/worker-return.schema.json) for its shape).
5. **Guard for more than 15 subfolders**: stop and ask for agreement (one-question gate: proceed /
   abort) before any launch. Say how many scouts run: up to 5 in parallel, at least one per code
   folder (one per ~1,500 source lines).

## Procedure

### 0. Verification command
Read the root manifest to set `VerificationCommand`: `package.json` → `npm test`; `Cargo.toml` →
`cargo test`; `go.mod` → `go test ./...`; `pyproject.toml`/`pytest.ini` → `pytest`;
`*.sln`/`*.csproj` → `dotnet test`; `composer.json` → `composer test`; `Makefile` → `make test`;
otherwise `<test-command>`.

### 1. Discovery and pruning
1. **Breadth-first walk**, one level at a time (never recursive `find` or `ls -R`). Keep
   intermediate folders and manifests. Skip symbolic links, hidden and system folders (`.git`,
   `node_modules`, `vendor`, `venv`, `dist`, `build`, `third_party`), and `.gitignore` patterns.
2. **Bottom-up pruning**: keep only folders that contain source code or a schema (common
   extensions: system, managed, scripting, web/mobile languages; `.sql .proto .graphql .thrift
   .prisma`; infrastructure `.tf .hcl`) or that contain subfolders with such files. Exclude
   manifests, lockfiles, fixtures, docs, `.csv/.tsv/.parquet`, and folders that hold only tests
   (`tests`, `testdata`, `*_test.*`, `*.spec.*`).
3. If more than 15 folders remain: apply the guard above.

### 2. Strategy
- 5 folders or fewer: process directly, bottom to top.
- More than 5: partition by adaptive depth. Start at depth 1; 3 to 5 nodes become partition
  roots; fewer than 3 → depth +1, maximum 3; more than 5 → keep the 3 or 4 largest separate and
  group the small ones. Then process the partitions in batches, 5 scouts in parallel at most.

### 3. Scouts and contracts (post-order walk, leaves first)
- **Scout** (`Agent`, `general-purpose`, explicit `model`, read-only, no subagents). Prompt: "You
  are a read-only code explorer. Analyze the sources of the folder and return JSON
  `{"interface": string[], "invariants": string[], "side_effects": string[]}`. Write no file.
  Never infer routes, RPC methods, enums, or invariants from file names. Cite
  `[file:symbol_or_option]` for each entry. Use `["None"]` if nothing is explicit."
- **Reading**: no byte limit. List the top-level definitions first. Then read each non-test file in
  full, in blocks of about 1,500 lines cut at definition boundaries (never inside a body), one scout
  per block. Order: contracts, schemas, manifests; entry points, then sources in alphabetical
  order; templates and configs of 200 lines or fewer; never tests. If a scout fails: warn and write
  `["(Details pending/documentation failed)"]`.
- **Correction policy**: if `target_filename` already exists, read it (never overwrite blindly).
  Extract the historical symbols and invariants, merge them with the verified output, and edit
  while you keep the valid developer notes.
- **Propagation**: pass the `interface` of the merged children in the prompt of the parent scout.
- **Verification**: `VerificationCommand`, or the manifest of the folder or its ancestor. Bazel:
  always use valid targets (`//path/...` or `//path:all`, never `//path...` or a bare `...`).
- **Template**: **Component Package (Peanuts)** if the folder has direct code, **Intermediate
  Blueprint** if it has only children. Use relative links only to contracts that exist.

### 4. Root compilation
1. Merge the `subtree_index` files. If a partition failed: write "(Documentation failed / Subagent
   execution timeout)" at the root and continue.
2. Document the intermediate folders (Intermediate Blueprint template).
3. **Root contract**: always the **Repository Root Blueprint** template, which aggregates the
   boundaries of the subfolders. Keep the existing title and overview. For direct sources at the
   root: pass them to a scout for `## Local Interface & Invariants`. Diagrams show verified
   boundaries only.
4. **Final verification (critical)**: reread **every** contract that was created or changed. Each
   entry cites a verified `[file:symbol]` (or `None`). The Markdown is valid. The test targets are
   valid. Each relative link points to an existing file (remove or fix it otherwise). Re-verify
   each claim about security or critical behavior with grep or a direct read.
5. **Drift review (optional)**: one-question gate. If yes, **call the Skill tool with
   `goldfish-drift-report`** on the changed contracts (missing coverage and doc-to-code
   hallucinations).
6. End cleanly.
