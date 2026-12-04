---
name: goldfish-draft
description: "Write a technical design doc step by step from a brief (concepts_brief.md), notes, or a context file: overview and goals, technical plan, alternatives, detailed implementation plan without code, with user agreement after each section. Design only, no implementation. Triggers on /goldfish-draft, 'write the design doc', 'turn this brief into a spec'. Leads into goldfish-review. For an SDD spec (spec.md/plan.md), use sdd-specify / sdd-plan."
model: claude-sonnet-5-5
user-invocable: true
type: domain
priority: medium
scope: cross
dependencies: []
conflicts: []
---

# Goldfish Draft — build the design doc, section by section

Shared rules and "drafting-only" rules: `~/.claude/skills/goldfish-review/execution-rules.md`
(read it first). Write in plain English, artifact first, never agree by reflex.

**Critical reminders**: design only (no production code); one question per response; write in
`design_draft.md`, never in chat; do not go to the next section without agreement.

**The author decides the architecture**: when a decision has several defensible answers (data
model, component boundaries, storage, protocols), present up to three options with the mechanism,
the trade-offs, and the failure conditions. Then ask one gate question. Do not rank the options,
do not mark a default, do not choose. If the author says "you choose", repeat the trade-offs and
ask the same gate again. Mechanical choices with one answer (file name, format) are decided alone.

## Optional input

`Context File`: predecessor (`docs/designs/<name>.md`, `concepts_brief.md`,
`discussion_summary.md`).

## Section approval gate (steps 2 to 5)

After each write to `design_draft.md`, in the same turn: 1) visible chat text: the section written,
2 or 3 key decisions, the file path; 2) one `AskUserQuestion` gate (one question,
`multiSelect: false`): "Approve [section] and go to the next" / "Request revisions of [section]".
Never a gate with an empty answer text. For revisions without detail: ask in chat what to adjust.
Also accept comments the user leaves in the file.

## Steps

1. **Predecessor context**: use `Context File` if given. Otherwise, by priority: `concepts_brief.md`
   (`./`, artifacts folder, `scratch/`), then `discussion_summary.md`. If none exists, ask in chat
   (problem, goals, context) or suggest `goldfish-brainstorm`. Confirm the context and get
   agreement to start. Author: the brief author, otherwise `git config user.name`, otherwise ask.
2. **Overview, problem, goals, non-goals** (template
   [references/design_doc.md](references/design_doc.md)): the *why* more than the *how*. Write
   `design_draft.md`, announce, gate.
3. **Technical plan**: changes in prose, new components, modified files, APIs; text diagrams (ASCII
   or Mermaid). Update the file, announce, gate.
4. **Alternatives**: reread `Alternatives Weighed` in the context (never from memory: drafting often
   runs in a new session). If it is absent, ask which options were rejected and why. Write
   "Rejected by author: <reason>". Never write "Rejected by maintainer" without a link to an issue,
   discussion, or PR. Update, announce, gate.
5. **Detailed implementation**: enough detail to implement with no structural decision left. One
   single list; **each** file created, modified, or deleted (docs, schemas, config, and tests
   included) with a relative path and a *what/why* reason; **no code** (pseudo-code, APIs, and
   schemas are allowed). Update, announce, gate.
6. **Finalization**:
   1. **Reconcile with the predecessor** (no zoom-out review here: `goldfish-review` does it
      cold). Reread the context from step 1 and compare it with the draft. A *contradiction* is a
      question the brief settled differently: report all of them. An *addition* is a question the
      draft settles that nobody raised: report it only if it changes the architecture, an external
      interface, or a dependency. List the contradictions first (one line, with quotes from both
      sides) and ask the user to decide each one. Do not align the draft alone (the draft can be
      right: it read code). If a contradiction stays open: stop. If there is no predecessor: skip.
   2. **Target folder**: the one requested, otherwise detect (`docs/designs/`) and gate: save
      there / custom folder (open question in chat).
   3. Index: if `<DESIGN_DIR>/SITEMAP.md` exists, add the design to it (link, date, author,
      components, description), otherwise the folder `README.md` if it exists.
   4. Write `<DESIGN_DIR>/<FEATURE>.md` in clean Markdown (valid tables, closed blocks).
   5. Give the link and recommend `goldfish-review <path>`.
