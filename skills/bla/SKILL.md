---
name: bla
type: utility
priority: medium
scope: security
model: claude-sonnet-5-5
dependencies: []
conflicts: []
description: >
  Hardens, at the end of a project, the build artifacts of a proprietary project (Electron app,
  native binary, APK, WebAssembly, JS bundle, model) against automated reverse engineering and
  copying, via the npm CLI `bla-agents` (BLA — Blind LLM Agents, `qybaihe/bla`, MIT). Adds decoys
  and inert computational cost to the shipped build, never to the source code. Invoked standalone,
  or at the end of `team-dev --full` (Phase D6.5) for any project that ships a client artifact (not
  for a pure backend, and not for an open-source project). Requires npx/Node and the user's explicit
  consent (CLI component, `.claude/mcp-choices.json`).
---

# BLA — confuse the trail before you ship

Protects **your own** build artifact against reverse engineering and copying by adding inert
structures (opaque predicates, decoys, misleading metadata) that only an automated inspection
pipeline encounters. Method tooled by [`bla-agents`](https://github.com/qybaihe/bla) (MIT, see
`CREDITS.md`). This skill installs nothing on disk: it calls the CLI through `npx`, which
downloads the package on each call unless the local npm cache already has it.

## Out of scope — never invoke if

- **The project is open source**, or its repository is public: hardening code that is already
  readable by everyone has no effect, and adding decoys to a public repository would hinder
  legitimate contributors far more than any copier.
- **There is no client artifact to ship**: a pure backend, an API with no distributed build, an
  internal tool — nothing leaves the server, nothing to harden.
- **The target is not the user's own**, or they do not have explicit authorization to modify and
  distribute it. BLA is a defensive tool, never a tool against third-party software (see the
  repository's `DISCLAIMER.md`).

In any of these cases: say so and step back, without calling the CLI.

## Optional input

If `team-dev` (Phase D6.5) supplies the build folder detected in B4/B5 and the project type, use
them without asking again. Otherwise ask for the artifact folder and confirm ownership and
authorization.

## Consent (CLI component)

First call in the session: check `.claude/mcp-choices.json` (key `cli:bla`). With no recorded
decision, stop and ask through `AskUserQuestion` — state that the command downloads and runs the
third-party npm package `bla-agents` (`npx -y bla-agents@<version>`), that it writes files under
`.bla-hardened/` and, only on explicit request, replaces recognized build-output files (never the
source code). A refusal is respected silently in later sessions (see CLAUDE.md's MCP and plugin
consent rule).

## Pinned version

Use an exact version, never `@latest`: `3.15.2` as of this skill's integration. Check the latest
stable release on [npmjs.com/package/bla-agents](https://www.npmjs.com/package/bla-agents) before
a new project and update this line if a newer version is chosen.

## Flow (always in this order)

1. **Build first.** Make sure the production build exists and is current (`npm run build` or
   equivalent): BLA targets the build output, never the source.
2. **Preview, writing nothing to the project**:
   ```bash
   npx -y bla-agents@3.15.2 harden . --dry-run
   ```
   Read the report: detected formats, exclusions, output size, `nextSteps`. Show this summary to
   the user before going further.
3. **Harden into a partial mirror** (`.bla-hardened/`, nothing ships yet):
   ```bash
   npx -y bla-agents@3.15.2 harden .
   ```
4. **Ask for consent before any promotion** onto the real build output — never apply it silently:
   ```bash
   npx -y bla-agents@3.15.2 harden . --apply
   ```
   Only recognized build-output files are replaced (never the source code); the originals are kept
   outside the project to allow `--restore`.
5. **Verify functional equivalence before shipping**: run the project's test suite against the
   promoted build. A failure requires an immediate `--restore`, then a new pass that excludes the
   offending file (`--exclude <path>`) or a lower intensity — never a promotion that breaks the
   product.
   ```bash
   npx -y bla-agents@3.15.2 harden . --restore   # if a test fails
   ```
6. **Never turn on the active runtime shields** (`--self-seal`, `--sidecar-entangle`, the
   anti-CDP/Frida protections that run during normal use) without the user explicitly asking for
   them and without confirming runtime equivalence first — these are the only parts of BLA that run
   while the end user uses the product; everything else is inert and only triggers on automated
   inspection.

## What it changes, in one sentence for the user

Inert structures (math predicates with no effect, decoys, misleading metadata) are added to the
shipped version to slow down and mislead an automated reverse-engineering pipeline. Nothing is
encrypted; this is not absolute secrecy: an API key or a production secret must never depend on
this hardening, and stays server-side (consistent with CLAUDE.md's "Secrets" section).

## Report to the user

Summarize, never paste the raw JSON as-is: artifacts processed, size before/after, what was
excluded and why, the `--apply` result (promoted or not), the test result after promotion, and the
next `nextSteps` item if the report names one.

**⚠️ Fallback**: if `npx`/Node is missing or the user declines the component, say so and offer to
continue without hardening — this never blocks the delivery.
