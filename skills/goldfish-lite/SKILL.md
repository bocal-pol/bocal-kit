---
name: goldfish-lite
description: "Fast protocol for small iterations (fix, refactor, spec revision): critique (Elephant) → checklist → spec review by a Goldfish → execution → adversarial diff review by a Goldfish → triage. State machine driven by the commands checklist, goldfish/review, exec. Triggers on /goldfish-lite, 'goldfish lite', 'review my diff cold', 'adversarial review of this change'. For a structural project, use goldfish-brainstorm then goldfish-draft."
model: claude-sonnet-5-5
user-invocable: true
type: domain
priority: medium
scope: cross
dependencies: []
conflicts: []
---

# Goldfish Lite — fast iteration with a cold review

Two personas: **Elephant** (rich context, builder) and **Goldfish** (zero context, ruthless
evaluator, subagent). Shared rules: `~/.claude/skills/goldfish-review/execution-rules.md`.

**One section per trigger.** Run exactly the section linked to the current command (user command,
"Proceed" approval, subagent reply). Never run the next sections. `Halt` = stop all tool calls, end
the turn, wait.

## Transitions and aliases

- `goldfish` and `review` are aliases tied to the last completed section: after the checklist (2A)
  or a spec triage (5) → spec review (2B); after execution (3) or a diff triage (5) → diff review
  (4). A diff or PR given explicitly takes priority. With no task in progress, the repository
  changes can be reviewed alone (section 4).
- **Forbidden**: spec review before the checklist; diff review without a diff; repository edits in
  sections 1 and 2 without `exec` or approval; `exec` directly after section 1 (answer with the
  advisory below and recommend `checklist`); closing the task on a spec LGTM (after a spec LGTM,
  the only next step is `exec`); changing the repository during triage (section 5 writes only
  `goldfish_lite_checklist.md`, in steps 2 and 4).
- **Recovery advisory**: for an invalid or out-of-order command, start with a `> **BLUF:**` marked
  **`[State Advisory]`**: "Cannot execute <action> in <state>. Recommended action: <valid
  command>.", then `---`, then advice, then halt.
- "Execute" also covers changes to specs and docs. The fast path (`exec` after the checklist with
  no spec review) is allowed. The diff review always applies.
- Format: clickable links to files and lines; a one-paragraph `> **BLUF:**` followed by `---` (the
  conclusion in plain words and the recommended action, with no raw IDs or code); non-sycophantic
  posture.

## 1. Critical pause (Elephant, critique)

Trigger: the user describes a task (`/goldfish-lite` or a request for the protocol). **Write
nothing in the repository.**
- **Anchor in the code**: read the target files, callers, tests, and the folder README. Verify
  external contracts in their definitions. If a contract is not accessible: mark it
  **`[⚠️ UNVERIFIED]`**, warn about the risk, and agree on immediate proof or a deferral
  **`[⏳ ACK]`** with a planned empirical test.
- Open with a `> **BLUF:**` (ready for `checklist`, or blocked), then a skeptical dialogue.
- If several viable alternatives exist: write `goldfish_lite_alternatives.md` (section
  `## Alternatives Considered`, BLUF on the recommended option), link it in chat, no inline
  discussion. Omit it if the task is trivial.
- End: "If this approach suits you, type **`checklist`**." Halt.

## 2A. Checklist (Elephant, planner)

Trigger: `checklist` only. No code and no formal design.
1. Create or update `goldfish_lite_checklist.md` (working directory): each change target
   (clickable file/lines or command) as `- [ ]` with a reason; deferred empirical tests,
   `[⚠️ UNVERIFIED]` risks, agreed exclusions, accepted `CONTEST` rationales. In an iterative loop:
   keep the finished tasks (`- [x]`) and remove the `**Spec Review Status:**` line if the tasks
   change. Legend at the bottom: `[⚠️ UNVERIFIED]` external contract to prove; `[⏳ ACK]` accepted
   assumption, empirical test planned.
2. **Spec barrier**: a spec review is recommended if there are 2 or more production files (docs
   excluded), concurrency or async code, a public API, or an `UNVERIFIED`/`ACK` tag. Otherwise
   the change is routine and a direct `exec` is reasonable.
3. Announce the checklist. Always offer **`goldfish`/`review`** (spec review first) and **`exec`**.
   Never say that the review is optional. Halt.

## 2B. Spec review (Goldfish)

Trigger: `goldfish`/`review` after 2A or 5. If it comes from section 5: update the checklist
first. If the `Agent` tool is missing: say that a review in the same context is not a Goldfish
review, propose `exec`, halt. Otherwise launch a "Goldfish Specification Reviewer" subagent
(`Agent`, explicit `model`) with the checklist content and the task, **with no history**.
Adversarial posture; material problems only; no style nits. Binary contract: `[✅ LGTM]` if there
are zero findings, otherwise findings only, labeled `[P0]` blocking, `[P1]` defect, `[P2]` polish,
`[P3]` nit. Do not report again the accepted exclusions and `CONTEST` items. No diff check
(nothing is implemented). Grid: scope and YAGNI; tagged contracts and invariants; edge cases and
failure modes; actionable test plan. Halt.

## 3. Execution (Elephant, builder)

Trigger: `exec` (or "implement the checklist", or "Proceed") after 2A or 5.
1. Read `goldfish_lite_checklist.md` (apply comments and adjustments). **Before the first edit**,
   record the review base: the starting commit and the changes already present (do not stage or
   commit the user's files; outside Git: the initial content of each target). If `exec` comes from
   section 1: recovery advisory, no implementation.
2. Implement the `- [ ]` items and stay in scope (no command or file outside the checklist, no
   abstraction nobody asked for). Write precise code, with comments for non-obvious logic.
3. Run the tests of the targets. Fix mechanical failures alone while progress continues, **and
   never weaken or delete an assertion**. Stop and ask (BLUF on the blocker, error excerpt, cause,
   proposed fix) if the error repeats, if a fix creates another failure, if convergence stalls, or
   if the fix goes outside the checklist. On success: check `- [x]` and give a short test summary.
4. Invite the user to type **`review`**/**`goldfish`**. Halt.

## 4. Adversarial diff review (Goldfish)

Trigger: `review`/`goldfish` after 3 or 5, or a standalone diff.
1. **Scope** (the presence of a checklist alone does not establish an active task). Standalone: the
   diff or PR provided, otherwise tracked and untracked changes. Active task: every change since
   the recorded base (commits, staged or not, deletions, content of new untracked files;
   `git diff <start-commit>` and `git ls-files --others --exclude-standard`). Verify each checklist
   target. If the base is missing or a target is unreadable: stop and report incomplete coverage.
   Never ask for an LGTM.
2. Launch a "Goldfish Reviewer" subagent (`Agent`, explicit `model`) with the checklist, the
   inventory, and the full content of the changes, with no history and no author justification. If
   the `Agent` tool is missing: stop.
3. Grid (doc/spec diff: replace items 1 to 3 with factual consistency with the checklist, clarity,
   links, line length): thread and state safety; boundary conditions (null, off-by-one,
   exceptions); test coverage and regression; YAGNI audit; contract and tag audit (require the
   planned empirical test and the removal of the tag). Adversarial posture, findings anchored at
   file:line, same binary contract `[✅ LGTM]`/findings only. Halt.

## 5. Post-review resolution (Elephant, resolver)

Trigger: a subagent reply (2B or 4). **Change no repository file.** Route: spec (2B), active-task
diff, or standalone diff (resolution in chat, with no checklist read or write).
- **`[✅ LGTM]`**: for a spec, write `**Spec Review Status:** Verified [✅ LGTM]`, BLUF
  **`[✅ LGTM]`**, invite the user to `exec`; do not close. For a task diff, update the checklist,
  BLUF, closing summary (files, tests), ask what is next. For a standalone diff, state the clean
  result and stop.
- **Findings**: triage as a presentation only. Cross-check with the code or spec, number them
  `[X] [PY]` (continuous index, priority `P0` > `P1` > `P2` > `P3`), group `PROPOSE FIX` (verified
  defects, proposed fix, links) before `CONTEST` (false alarm with concrete proof). Open with
  **`[🛠️ X FIX | 🛡️ Y CONTEST]`**. Let the user overturn a classification. For everything contested
  or dropped: record the accepted `CONTEST` items in the checklist, then close as above.
- End: for a spec → `checklist` (update), `exec` (update and implement), or `goldfish`/`review`
  (update and review again). For a task diff → `checklist` (fix tasks) or `exec`. For a standalone
  diff → present the triage and stop. Halt.
