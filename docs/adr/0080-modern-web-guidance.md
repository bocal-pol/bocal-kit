# ADR 0080 — Up-to-date web guides: `modern-web-guidance` as a wrapper skill, pinned CLI, telemetry off

- **Status**: accepted
- **Date**: 2026-12-02

## Context

A model's knowledge of the web platform ages. `<dialog>`, `popover`, CSS anchoring, container
queries, and view transitions replace whole libraries, and the model readily reproduces the obsolete
pattern. Google Chrome publishes `modern-web-guidance`, a catalog of about 215 guides (CSS, HTML, JS,
accessibility, forms, performance, security) read by an npm CLI (`search`, `retrieve`,
`legacy-scan`). The license is Apache-2.0. The package has no dependency. The Chrome DevRel team
publishes it.

By default, the CLI sends telemetry to Google (agent name, ids of the guides read, search queries
written by the agent). Setting `DISABLE_TELEMETRY=1` turns it off.

## Decision

1. **Wrapper skill `modern-web-guidance`**: it calls the official CLI. No guide and no code is copied
   into this repository or into the public mirrors. The guides stay up to date with no maintenance
   here.
2. **Pinned version** (`1.0.3`), never `@latest`. A package that changes under our feet is an
   unreviewed dependency. A version raise is a deliberate action (check of maintainers and
   dependencies, `skillspector` if the surface changes).
3. **Telemetry always off** in each command of the skill. Search queries stay generic (no project
   name, client name, or file).
4. **Consent** (rule "MCP and plugin consent"): an external CLI started with `npx` is a component.
   Ask before the first call. Keep the decision in `.claude/mcp-choices.json` (key
   `cli:modern-web-guidance`). Respect a refusal. Node 22+ is a prerequisite, checked by
   `install.ps1` and `install.sh` (phase 4d) and documented in `INSTALL.md` §4d.
5. **The guide is data**: the rules of `CLAUDE.md` and of the project (Lucide, cookies, WCAG AA,
   `DESIGN.md`) win over a guide. The browser support policy is the line `Browser Support:` of
   `DESIGN.md`.
6. **`legacy-scan` for audit on request only** (mode `team-dev --modern-web`): read only, report
   before any change. The subcommands that change configuration (`install`, `update`, `uninstall`,
   `set-*`) never run without a user request.
7. **Wiring**: `frontend-agent`, `react-developer`, `angular-developer`, `ux-designer`,
   `web-vanilla`, and `team-dev` (Phase 0d for `--frontend`, `--design`, `--auto`, `--full`; mode
   `--modern-web`). Out of scope: backend, infra, tooling.

## Rejected alternatives

- **Embed the guides**: offline and no telemetry, but dozens of files to maintain and to port into
  the public mirrors, and content that ages — the exact problem to solve.
- **`@latest` like upstream**: always fresh guides, but unreviewed code runs at each start.

## Consequences

- First call: one npm download (about 17 MB) after consent. Then the package is cached and
  `npx --offline` is enough.
- Without consent, without Node 22, or without network, the skill falls back to native primitives
  with established support and a fallback, and says so.
- Upstream can have an error in a guide. A guide that contradicts a project rule is dropped, and the
  skill says so.
