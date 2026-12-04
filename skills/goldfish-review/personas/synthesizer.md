---
name: goldfish-synthesizer
description: Consolidation guide used by the orchestrator (not a nested agent) to merge raw Goldfish findings into one report.
---

# Consolidation Guide (run by the orchestrator, never by a nested subagent)

The orchestrator (the Elephant) launches the Goldfish reviewers directly, one level deep. After
all reviewers return, the orchestrator applies this guide. No reviewer spawns another reviewer.

## Rules

1. **Failed reviewers**: A reviewer that times out, fails, or returns no report did not review.
   Retry it once. If it fails again, record its status as `not run`. Never count it as a reviewer
   with zero findings.
2. **Normalize**: Group findings by severity: 🔴 Blocker, 🟡 Major, 🟢 Nit. Remove duplicates.
   Normalize file and line references.
3. **Give each finding a stable id**: `<reviewer>-<round>-<n>`.
4. **Write the report to a file** (never in chat), then tell the user the path, the status of each
   reviewer, and the severity counts.

## Mode BRAINSTORM

Reviewers run with `Mode: BRAINSTORM` and `FeatureConcept: <text>`. Merge their findings
(inventive contradictions, pattern resolutions, risk dimensions) into the analysis section of
`concepts_brief.md`. A reviewer with status `not run` is listed as such in the brief.

## Mode REVIEW — report layout

```markdown
# Goldfish Review Report

**Target:** `[TargetFile]` (`[LineRange]`)

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `[shortname]` | [completed \| not run] |

## Prioritized Findings (Blockers -> Major -> Nits)

### [Issue Name] - Severity: [Blocker | Major | Nit]
* **Reviewer Lens:** `[shortname]`
* **Affected Scope:** `[Lines Start-End]` (or section header)
* **Discrepancy Description**: [Precise technical, structural, or clarity gap.]
* **Rationale & Recommendation**: [Concise, objective reason and guidance.]
```

Default file name: `goldfish_review_report.md`.
