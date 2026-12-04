# ADR 0081 — Goldfish review: the `goldfish-*` family, personas as resources, one level of subagents

- **Status**: accepted
- **Date**: 2026-12-04
- **Complements**: 0014 (agent hierarchy), 0046 (one level of subagents)

## Context

`gauntlet-council` judges a deliverable (code, text, design, decision) with a panel of five personas.
The judges are independent of each other. Each judge receives the complete deliverable. The skill does
not require the judge prompt to exclude the conversation history. It does not impose an ordered reading
protocol (zoom-out, comprehension, critique). A review by the same context that wrote the document
confirms its own implicit assumptions. The Elephant-Goldfish Model (Google, Apache-2.0) does the
opposite. The main agent (the Elephant) keeps the context and writes. The Goldfish reviewers start
without the conversation history. They read the document and the files that it cites. No known case of
a missed self-review exists. The decision comes from a method risk, not from an incident.

## Non-goals

- Judging code or a deliverable that is not a document (see `gauntlet-council`).
- Supporting a harness other than the primary one.
- Tracking the upstream project continuously.

## Decision

1. **Eight `goldfish-*` skills**:
   - `review`: five ordered steps (zoom-out, comprehension, critique, intermediate zoom-out,
     implementation readiness);
   - `review-loop`: reviewers, then resolution, until two clean rounds;
   - `resolve`: triage of the findings and application of the fixes;
   - `brainstorm`: from a vague idea to a brief, reviewed by seven reviewers;
   - `draft`: a design doc written section by section;
   - `lite`: fast review of a diff;
   - `bootstrap`: one contract README per folder of existing code;
   - `drift-report`: differences between documents and code.

   In interactive mode, `review` calls `review-loop` (steps 7 and 9) and `resolve`. The personas,
   the standards and the execution rules are in `goldfish-review/`. The skills derive from the upstream
   project with attribution (`NOTICE.md`, licence included, commit `c01b71c` of
   `google/elephant-goldfish-model`, read through the fork `bocal-pol/elephant-goldfish-model`).
2. **Isolation is mandatory.** The skills that launch reviewers (`review`, `review-loop`,
   `brainstorm`, `lite`, `bootstrap`) stop when the host has no subagent tool. A review in the same
   context is not a Goldfish review.
3. **Personas are resources of `goldfish-review`, not agents.** An agent file is an orchestrator with
   six fields. The ten personas (eight reviewers, plus `synthesizer` and `bootstrap_orchestrator`)
   would have raised the agent count from 60 to 70. They would have mixed leaf reviewers with the
   orchestrators of the three-level hierarchy.
4. **One level of subagents.** The orchestrator launches the reviewers directly. The upstream
   "synthesizer" launched subagents itself. It is now a consolidation guide that the orchestrator
   applies. Known limit: this consolidation runs in the author's context.
5. **The model is explicit** in each subagent call (a subagent does not inherit the skill model; the
   same finding is in `gauntlet-council`).
6. **No `disable-model-invocation`**, so that the model can start a review when the user asks for it.
   `review-loop` and `resolve` must stay callable by another skill. `review` and `brainstorm` could be
   human-only, because no skill calls them. The description alone signals the cost ("explicit
   invocation only", present in `review` and `brainstorm` only). No technical mechanism stops the model
   from invoking these skills. Review this choice if an unwanted invocation occurs.
7. **Finding triage is kept unchanged**: `PROPOSE FIX`, `CONTEST` (verifiable proof), `ESCALATE`
   (proof outside the reviewer's reach), `DECLINE`. A direct command re-verifies each Blocker or Major
   finding (the "Critical or High" level of the repo rules) before it is confirmed.

## Alternatives rejected

- **Add these principles to `gauntlet-council`.** It already covers documents, with five business
  angles (security, architecture, product, performance, maintainability) that it rewords for a
  deliverable that is not code. Adding history exclusion, five ordered steps and document standards
  would put two step orders and two sets of criteria in one skill. Rule of choice:
  `gauntlet-council` to judge a deliverable by business angles; `goldfish-review` to review a document
  without conversation history.
- **Ten `agents/*-agent.md` files.** The agent count would go from 60 to 70, with leaves that are not
  orchestrators (decision 3).
- **One read-only reviewer agent** (`tools: Read, Glob, Grep`) that takes the persona as input. It would
  add one agent (61) and enforce read-only access and the single level through the tool list. Not
  chosen so far, because no incident exists. Reconsider if a reviewer edits a file or launches a
  subagent.
- **Review in the writing session with an instruction to forget the context.** Decision 2 excludes
  it. The context stays present.

## Consequences

- Cost: `goldfish-review` launches 2 reviewers at step 5, 1 at steps 6 and 8, and 3 at step 7 for each
  round (5 rounds at most in interactive mode, plus one re-audit per step, so up to 2×5 rounds at steps
  7 and 9). Step 9 exists only with an implementation plan and launches 3 reviewers for each round.
  In uninterrupted mode: one pass per step. `goldfish-brainstorm` launches 7 reviewers. The model is
  chosen at each call (decision 5). `goldfish-review` and `goldfish-brainstorm` use the large model
  for heavy orchestration.
- Partial isolation: a `general-purpose` subagent still loads the global and project instruction files,
  the primer, the hindsight journal and the memory index. Only the conversation history is excluded,
  by the orchestrator prompt. This leak is accepted so far. No mitigation (a dedicated agent type
  without memory) is in place.
- Read-only access and the single subagent level are prompt rules, not technical controls. A
  `general-purpose` subagent has all the tools.
- Stop without a subagent tool: the skill shows a message and returns control, with no fallback. The
  user starts again from a context that has the tool. The loop runs 5 rounds at most. A Goldfish can
  read any file of the repository. Only the instruction limits it to the document and its references.
- Public mirrors: attribution is central in `goldfish-review/` (`NOTICE.md`, `LICENSE`). A mirror that
  copies one skill alone must add these files. In Antigravity, the stop without a subagent tool can
  make the review skills inert (no confirmed equivalent tool, see `PORTING-NOTES.md`).
- Accepted overlaps: `goldfish-bootstrap` with `onboarding` and `project-map`; `goldfish-brainstorm`
  with `cadrage`; `goldfish-drift-report` with `sdd-converge`; `goldfish-draft` with `sdd-specify` and
  `sdd-plan`; `goldfish-lite` with `code-review`, `codex-review` and `explain-diff`. At the next
  `/improve-skills` pass, if the maintainer sees in `skill-selection.log` (skill, project, arguments)
  that one of these skills serves a need that an existing skill covers, the maintainer removes it and
  does not keep two paths.
- Unequal justification: only `review`, `review-loop` and `resolve` answer the risk in the Context.
  `bootstrap`, `brainstorm`, `draft`, `lite` and `drift-report` come from the upstream project with no
  demonstrated present need. The removal criterion above applies to them.
- The personas have two roles: `brainstorm` reuses seven files of `personas/` with another lens
  (`Mode: BRAINSTORM`). A change to a persona for review also changes the brainstorm.
- Maintenance: nobody tracks the upstream project continuously. The baseline `c01b71c` is the
  reference for any synchronization.
