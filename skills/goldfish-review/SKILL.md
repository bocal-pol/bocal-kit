---
name: goldfish-review
description: "Review of a design document (spec, design doc, implementation plan, README) by Goldfish reviewers without conversation history, in 5 ordered steps: zoom-out, comprehension test (paraphrase first), critique, intermediate zoom-out, implementation readiness. Reports are written to files; findings are triaged through goldfish-resolve. Explicit invocation only — never automatic, costly in subagents. Triggers on /goldfish-review, 'review this design doc cold', 'goldfish review', 'pass this spec to the goldfish'. To judge code or a non-document deliverable, use gauntlet-council."
model: claude-opus-5-5
user-invocable: true
type: orchestrator
priority: medium
scope: cross
dependencies: []
conflicts: []
---

# Goldfish Review — review without conversation history in 5 steps

Derived from the Elephant-Goldfish Model (Apache-2.0, see `NOTICE.md`). The Elephant (you) keeps the
context. Each Goldfish is a subagent that reads the document **without** the conversation, to
reveal implicit assumptions. A review in the same context is not a Goldfish review: if the `Agent`
tool is missing, stop and say so.

## Optional input

- `TargetFile`: path of the document (otherwise ask in chat, then end the turn).
- `GoldfishContext`: reference files (optional). Links in the document that point inside the
  repository are added automatically. Links outside the repository and URLs need the user's
  agreement. Save a URL to a local file first.
- `Step`: `interactive`, `uninterrupted`, `feature_spec`, `implementation`, or one step from `5` to `9`.

**Read first** [execution-rules.md](execution-rules.md) (isolation, one subagent level, explicit
`model`, artifact first, no sycophancy, one-question gates).

## Workflow

### 1. Preparation

1. Get `TargetFile`, then `GoldfishContext` (open question in chat, no gate).
2. Before the first step that takes `GoldfishContext` (every step except step 6): read
   `TargetFile`, resolve the relative links, and add the existing files that are inside the
   repository.

### 2. Mode choice (gate, one question)

Unless `Step` is given:
0. Interactive, all steps with a stop point after each one
1. Consolidated report, no stop (`consolidated_review_report.md`)
2. Functional spec only (steps 5 to 8, no implementation)
3. Implementation plan only (step 9)

### 3. Semantic split (except mode 2)

Search for `## Detailed Implementation Plan` (or `## Implementation Plan`, `## Work Breakdown`,
`## Implementation Steps`). If found at line L: `FeatureRange = 1..L-1`, `DetailedRange = L..end`.
Announce it in chat with no gate. If there are several candidates: one-question gate. If there is
none: `FeatureRange` = everything, `DetailedRange` = N/A, propose steps 5 to 8.

### 4. The five steps

Personas are in `personas/`, standards in `standards/`. Each step writes its report to a file.

| Step | Target | Reviewers (launched in parallel) | Report |
| --- | --- | --- | --- |
| **5 Initial zoom-out** | file + context | `zoom_out` (standard `zoom-out`) + `inventive_catalyst` (`Mode: REVIEW`) | `zoom_out_report.md` (keep "No false compromise detected" if nothing is found) |
| **6 Comprehension** | `FeatureRange` + `DetailedRange`, **without** `GoldfishContext` | `comprehension`, **no standard** (tests the autonomy of the text) | `comprehension_report.md`: the two paraphrases verbatim first, then the findings |
| **7 Critique** | `FeatureRange` + context | `design_critic` + `structural` (standard `feature-spec`), `style` | `critic_report.md` |
| **8 Intermediate zoom-out** | file + context + path of `zoom_out_report.md` | `zoom_out` (standard `zoom-out`) | `intermediate_zoom_out_report.md` |
| **9 Implementation readiness** | `DetailedRange` + context | `implementation_readiness` + `codebase_details` (standard `implementation-readiness`), `style` | `implementation_readiness_report.md` |

Steps 7 and 9 go through the `goldfish-review-loop` skill: **call the Skill tool with
`goldfish-review-loop`** (interactive mode). In uninterrupted mode, launch the reviewers directly
and consolidate as described in `personas/synthesizer.md`.

### 5. Stop points (interactive mode)

After each step: announce the report path, then ask one gate question; option 0 = next step.
- Steps 5, 6, 8: "I update the document first (pause)" · "Pause, save and exit".
- Steps 7, 9: "Resolve the findings with the agent" · "I fix by hand (pause)" · "Pause".
- "Resolve": **call the Skill tool with `goldfish-resolve`** on the right report, apply the approved
  edits, reread `TargetFile` (the lines moved), then go to the next step or audit the current step
  again (**one re-audit per step only**).
- Manual edit: confirm the pause and hand control back. On return, reread `TargetFile` and run the
  step again (same limit). On the second return: note the leftovers as accepted trade-offs and move on.

### 6. Uninterrupted mode

Steps 5 → 9 with no pause, one report per step, then `consolidated_review_report.md`: findings
ranked 🔴 Blocker / 🟡 Major / 🟢 Nit, and a traceability matrix (raw finding → consolidated action).

## Rules

- A reviewer that fails twice is `not run` in the report, never "zero findings".
- Verify each Blocker or Major finding (the "Critical or High" level of the repo rules) with a direct command before you report it as confirmed.
- This review replaces neither the tests nor human judgment.

## Persistence

`*.md` reports in the working directory. Nothing is written to memory.
