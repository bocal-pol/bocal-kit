---
name: delegation-haiku
description: "Decide whether a research task or a mechanical task goes to a Haiku subagent (cheaper) or stays in direct handling, and how to delegate it without a loss of quality: criteria, stop rule, prompt instructions, check of the result. Triggers on /delegation-haiku, 'do this with Haiku', 'reduce the cost of this search', 'delegate the mechanical tasks'. Changes neither CLAUDE.md nor the agents."
model: claude-sonnet-5-5
user-invocable: true
type: utility
priority: low
scope: cross
dependencies: []
conflicts: []
---

# Delegation to Haiku — research and mechanical tasks

Decision guide, written from the idea of the `limite` skill of the `shared-skills` repository (no
text copied, because that repository has no license). It relies on the tiering in `CLAUDE.md`
("Token and cost optimization"): Haiku for mechanical and bounded work, Sonnet by default, Opus for
heavy orchestration. Nothing is installed. Nothing is written to `CLAUDE.md` or to `agents/`.

## 1. Delegate or handle directly?

**No subagent by default**: a subagent opens its own context and costs its own requests. Delegate
only if **all** these conditions are true:

- the task is **bounded** (expected result described in one sentence) and **mechanical**: search for
  files or symbols, wide reading to summarize, counting, collection of references, formatting,
  factual check;
- it needs **no architecture decision** and no judgment where an error would cost a lot;
- it is **large** or **parallelizable** (otherwise a direct call costs less than a subagent).

**Stop rule**: do not delegate to Haiku. Handle the task yourself or use Sonnet if the task touches
**more than 2 files to change**, needs an **architecture decision**, produces content that persistent
memory rereads or a multi-version synthesis, or if an error is silent and costly. If in doubt: Sonnet,
not Haiku (adversarial audit of 2026-06-23 in `CLAUDE.md`).

## 2. How to delegate

1. Use the `Agent` tool with an **explicit** `model: "haiku"` (a subagent does not inherit the model
   of the session).
2. Write a self-contained prompt: the goal, the exact paths, what to **return** (format, maximum
   size), what it must **not** do. Read-only by default: no file change, no command that writes.
3. One level only: the subagent does not launch other subagents.
4. Several independent searches: one message, several calls, in parallel.

## 3. Check what comes back

The result of a subagent is a **claim**, not proof. Before you use it:

- re-verify with a direct command (grep, read the cited file) each item on which an action or a
  conclusion rests;
- re-verify each Critical or High finding before you report it (rule "Verification of agent findings");
- for an empty or suspect result: say so and handle the task directly. Do not retry in a loop.

## 4. Never overwrite in silence

This rule comes from the original idea and stays right: if a delegation would replace an existing
file or configuration (a hand-written agent, a model note), **ask for confirmation** first and say
what changes. This skill never does it.
