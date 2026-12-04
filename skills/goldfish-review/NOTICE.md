# Notice — Goldfish skills

The `goldfish-*` skills (`goldfish-bootstrap`, `goldfish-brainstorm`, `goldfish-draft`,
`goldfish-lite`, `goldfish-resolve`, `goldfish-review`, `goldfish-review-loop`,
`goldfish-drift-report`) and the files under `skills/goldfish-review/` (personas, standards,
templates) are derived from the Elephant-Goldfish Model (EGM).

- Upstream: https://github.com/google/elephant-goldfish-model
- Read through the fork: https://github.com/bocal-pol/elephant-goldfish-model at commit
  `c01b71c8cdd099c96a403743a0c18f29e1d2f738` (2026-12-04)
- License: Apache License 2.0. A copy is in `LICENSE` in this folder.
- Original idea: Dave Rensin, "Elephants, Goldfish, and the New Golden Age of Software Engineering".
- This is not an officially supported Google product.

## Changes made to the upstream material

- Skills renamed with the prefix `goldfish-` and rewritten in French (personas and standards kept
  in English).
- Removed everything specific to other harnesses: plugin manifests, Codex/ChatGPT/Antigravity/
  Cursor/Windsurf/opencode adapters, `openai.yaml`, icons, site, CI, and test scenarios tied to
  those harnesses.
- Interactive gates use `AskUserQuestion`; reviewers launch with the `Agent` tool and an explicit
  `model`.
- Personas are resources of `goldfish-review`, not agents. The nested "synthesizer" agent became a
  consolidation guide run by the orchestrator (one level of subagents only).
- Added: Critical/High findings are re-verified by direct command; file names of the lite
  protocol renamed (`goldfish_lite_*`).
- Not ported: `docs/designs/*`, `TESTING.md`, packaging scripts, marketplaces.
