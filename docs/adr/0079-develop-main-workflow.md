# ADR 0079 — Git workflow: GitHub carries only `develop` and `main`

- **Status**: accepted
- **Date**: 2026-12-02
- **Replaces**: the "branches and one Pull Request for each work item" part of ADR 0020. The
  Conventional Commits of 0020 stay in force. Complements 0073 (local validation before PR).

## Context

The original workflow pushed one `feature/*` branch for each work item, opened a PR toward
`develop`, merged it, then opened a second `develop` → `main` PR. On a free GitHub account, each
branch push, each PR, and each merge into `develop` starts the CI again. A simple work item cost two
PRs and three or four runs, on three repositories (`claude-config` and its two mirrors). The minute
quota ran out (incident of 2026-11-26).

## Decision

1. **GitHub carries only `develop` and `main`.** Work branches (`feature/*`, `bugfix/*`,
   `hotfix/*`) stay local and optional.
2. **The work is integrated locally into `develop`.** Push `develop` afterwards, from `develop`,
   after `pr-gate.sh` passes on the current commit.
3. **One single PR for each batch: `develop` → `main`.** Open it only if the checks are green
   locally on `develop`. Merge it when the CI is green. `main` never receives a direct push.
4. **The `pre-tool-use.sh` hook enforces this.** It refuses a push of any branch other than
   `develop`, a push of `develop` from another branch, a PR opened from a branch other than
   `develop`, and a push of `main`. No environment variable opens these gates, except `GIT_ALLOW_PROTECTED_PUSH=1` (history maintenance), which lifts only the refusal to push `main` and the refusal of force-push. The `pr-gate` stamp has no exemption.
5. After the merge, `develop` catches up with `main` by a local fast-forward
   (`git merge --ff-only origin/main`).
6. External contributors to the public mirrors keep the fork → PR toward `develop` workflow. They
   have no write access to the repository.

## Consequences

- One CI run for each batch instead of three or four for each work item. The check of the `develop`
  push covers the PR toward `main` (same head SHA).
- A PR no longer protects `develop`. The guarantee comes from `pr-gate.sh` (local checks green on
  the pushed commit) and from the CI of the push. A regression pushed to `develop` is fixed by a new
  commit, before the PR toward `main`.
- Several agents working in parallel use local worktrees (ADR 0075). The integration into
  `develop` is sequential.
- A work branch left over on GitHub is deleted with `git push origin --delete`, which the gate
  exempts.
