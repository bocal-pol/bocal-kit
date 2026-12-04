# ADR 0081 — Cold-context review: the `goldfish-*` family, personas as resources, one subagent level

- **Status**: accepted
- **Date**: 2026-12-04

## Context

`gauntlet-council` judges a deliverable with a panel of personas. These judges read what the agent
gives them. No rule isolates them and no rule orders the steps. A review made by the same context
that wrote the document confirms its own implicit assumptions. The Elephant-Goldfish Model (Google,
Apache-2.0) does the opposite. The main agent (Elephant) keeps the context and writes. Goldfish
reviewers start from a fresh context: they read the document and its sources, never the
conversation.

## Decision

1. **Eight `goldfish-*` skills** (`bootstrap`, `brainstorm`, `draft`, `lite`, `resolve`, `review`,
   `review-loop`, `drift-report`), derived from upstream with attribution (`NOTICE.md`, attached
   license, upstream commit `c01b71c`).
2. **Isolation is mandatory**: without the `Agent` tool, the skill stops. A review in the same
   context is not a Goldfish review.
3. **Personas are resources of `goldfish-review`, not agents**: a file in `agents/` is an
   orchestrator with six fields. The ten personas (eight reviewers, plus `synthesizer` and `bootstrap_orchestrator`) would have raised the fleet from 60 to 70
   agents and blurred the three-level hierarchy.
4. **One subagent level only**: the orchestrator launches the reviewers directly. The upstream
   "synthesizer" launched subagents itself. It becomes a consolidation instruction.
5. **Explicit `model`** in each `Agent` call (a subagent no longer inherits the model of the skill).
6. **No `disable-model-invocation`**: `goldfish-review` calls `goldfish-review-loop` and
   `goldfish-resolve`. A human-only skill forbids this. The description limits the cost
   ("explicit invocation only").
7. **Finding triage** is kept as is: `PROPOSE FIX`, `CONTEST` (verifiable proof), `ESCALATE` (proof
   outside the reviewer's reach), `DECLINE`. The Elephant re-verifies a Critical or High finding
   with a direct command before it confirms the finding.

## Rejected alternatives

- **Extend `gauntlet-council`** with these principles: it judges code and decisions, not a
  document. Isolation and step order would have changed its nature.
- **Ten `agents/*-agent.md` files**: see decision 3.
- **Port the multi-harness adapters of upstream** (other agent CLIs and IDEs): no use here.

## Consequences

- Cost: a full review launches several `opus` subagents. It never starts automatically.
- Accepted overlaps: `goldfish-bootstrap` with `onboarding` and `project-map`;
  `goldfish-brainstorm` with `upfront-alignment`. If use shows a real duplicate, remove the skill
  instead of keeping two paths.
- Maintenance: upstream is not tracked continuously. The baseline `c01b71c` is the reference for a
  possible synchronization.
