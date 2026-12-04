---
name: goldfish-resolve
description: "Triage of the findings of a Goldfish reviewer by the Elephant: classify each finding as PROPOSE FIX, CONTEST (verifiable proof), ESCALATE (proof outside the reviewer's reach), or DECLINE (nit), write an annotated goldfish_review_report.md, then apply the approved fixes. Called by goldfish-review and goldfish-review-loop; usable alone on an existing review report. Triggers on 'resolve the findings', 'triage the review', 'goldfish resolve'."
model: claude-sonnet-5-5
user-invocable: true
type: utility
priority: medium
scope: cross
dependencies: []
conflicts: []
---

# Goldfish Resolve — triage and fix the findings

Run this skill **in the persistent session that wrote the document** (the Elephant). That session
remembers the reasons for the choices and writes better fixes. Shared rules:
`~/.claude/skills/goldfish-review/execution-rules.md`.

## Optional input

- `TargetFile`: the reviewed document. `LineRange`: a range or `full file`.
- `FindingsList`: aggregated findings (path of a review report, or a list given by the caller).
- Called by another skill with these three items: run with no questions. Called alone: ask for what
  is missing, **one item at a time** in chat, then confirm the configuration.

## Step 1 — Read

Read `TargetFile` on `LineRange` and parse `FindingsList`.

## Step 2 — Classify (one category per finding)

- **CONTEST**: the critique is wrong. Cite proof that the reviewer could read (file and symbol, or
  a decision written in the document).
- **ESCALATE**: the critique is wrong, but the proof is outside every file the reviewer can read
  (team convention, oral decision). Say so. Fix nothing: the user decides.
- **PROPOSE FIX**: the critique is valid. Define the exact text replacement.
- **DECLINE**: it is a nit. Record it without a fix (PROPOSE FIX stays possible if it is worth it).

Rules:
- A contest must be verifiable. "It was intended" is not proof: use ESCALATE or PROPOSE FIX.
- Add context only for a human reader. If only a subagent with no context needs it: ESCALATE.
- Never contest a comprehension gap: if a fresh reader cannot follow, the document lacks context.
- Never change a severity. A Blocker that looks like a nit: CONTEST with the reason.
- You wrote the document: wanting to contest is not proof that the reviewer is wrong.
- Verify each Blocker or Major finding (the "Critical or High" level of the repo rules) with a direct command (read the cited file) before you
  classify it.

## Step 3 — Report

Write `goldfish_review_report.md` (working directory), with the findings by severity:

```markdown
# Goldfish Annotated Review Report

**Target:** `[TargetFile]` (`[LineRange]`)

## Prioritized Findings & AI Suggestions

### [Issue n] [`[Reviewer]`] - Severity: [Blocker | Major | Nit]
* **Affected Scope:** [Lines Start-End] ([Sub-header])
* **Discrepancy Description:** [copied from the finding]
* **Rationale:** [copied from the finding]
* ***AI Suggestion:*** [CONTEST | ESCALATE | PROPOSE FIX | DECLINE]
* ***Justification:*** [detailed reason]
* ***Proposed Edit:*** Location: [line/heading] — Change: [exact replacement or deletion]
```

## Step 4 — Decision (one-question gate)

List the `ESCALATE` items in chat first (they need the user's knowledge, not approval). Announce the
report path, then ask one `AskUserQuestion` gate (one question, `multiSelect: false`):
- "Accept all": apply all `PROPOSE FIX` items in one batch on `TargetFile`; ignore CONTEST,
  ESCALATE, DECLINE.
- "Continue with no change".
- "Go through item by item": for each non-DECLINE item, show the detail and the proposed edit, then
  ask one question (PROPOSE FIX: accept / ignore / discuss; CONTEST: accept the contest / overturn
  it / discuss; ESCALATE: confirm no change / add the fact to the document / discuss). Change no
  file during the loop; apply in one batch at the end.
- Other: free instruction in chat (apply it, then step 5).

## Step 5 — Closing

Check that `TargetFile` is still coherent Markdown. Add `Status: resolved` at the top of the
report. Return control to the caller with the counts: accepted, contested, escalated, declined,
remaining.
