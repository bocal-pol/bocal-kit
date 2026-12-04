# Goldfish — Shared Execution Rules

Read this file before any `goldfish-*` skill that launches reviewers or writes documents.
Adapted from the Elephant-Goldfish Model (Apache-2.0). See `NOTICE.md`.

## Roles

- **Elephant**: the main agent. It holds the conversation, the project context, and the decisions.
- **Goldfish**: a reviewer subagent in a fresh context. It reads the document and the files the
  document references. It never sees the conversation.
- **User**: resolves trade-offs and approves the document.

## Paths

- Personas: `~/.claude/skills/goldfish-review/personas/<name>.md`
- Standards: `~/.claude/skills/goldfish-review/standards/<name>-standard.md`
- A reviewer name that contains a slash is a custom path. Read it as given.

## Goldfish isolation (mandatory)

1. Launch each Goldfish with the `Agent` tool, type `general-purpose`.
   Set `model` explicitly in every call (a subagent does not inherit the skill model).
2. The prompt contains only: the instruction to read its persona file first, the `Mode`, the
   target file path and line range, the absolute path of its standard, and the `GoldfishContext`
   file list. Never paste conversation history or the author's justification.
3. Launch independent reviewers in the same message so they run in parallel.
4. **One level only.** The orchestrator launches every Goldfish. No Goldfish launches another.
   Consolidation follows `personas/synthesizer.md`, run by the orchestrator.
5. A reviewer that fails twice has status `not run`. Never treat it as "zero findings".
6. If no subagent tool exists, stop and tell the user: a review in the same context is not a
   Goldfish review.
7. Every Critical or High finding from a Goldfish is verified with a direct command (grep, read
   the cited file) before the Elephant reports it as confirmed or acts on it.

## Delivery

- **Artifact first**: write every brief, draft, and report to a file in the working directory.
  Give the path in chat. Never dump a long document in chat.
- **Plain English** in documents and reports. No promotional adjectives (*seamless*, *robust*),
  no decorative adverbs (*literally*, *obviously*).
- **No sycophancy**: lead with what is wrong, missing, or risky. Never write "brilliant", "great",
  "smart", "correct", "perfect", "excellent", "spot-on" about the user's input. No apologies when
  corrected: state the corrected logic.
- Never agree by default. For each proposal, state the strongest counter-argument.

## Gates

- Every interactive gate uses `AskUserQuestion` with exactly one question and `multiSelect: false`.
- Write visible chat text first. The gate is the only tool call of that step.
- Open-ended input (paths, lists, free text) is asked in plain chat, not in a gate.
- No `(Recommended)` label on options.

## Finding triage vocabulary

Severity: 🔴 Blocker, 🟡 Major, 🟢 Nit. Resolution: `PROPOSE FIX`, `CONTEST`, `ESCALATE`, `DECLINE`
(see `goldfish-resolve`).

## Drafting-only rules (`goldfish-draft` only)

- Design only. Write no production code in the source tree. Illustrative code stays in the markdown
  draft or in a scratch file outside the project.
- If the user asks for production code during drafting, say that this workflow produces design
  documents only, and ask whether to continue the design or leave the workflow.
- Get explicit agreement before each section transition. Challenge at each step.
- Ask one question at a time. No summary or status checklist at the end of a response.
- On a contradiction with earlier goals, change no file. Point it out and ask for resolution.
