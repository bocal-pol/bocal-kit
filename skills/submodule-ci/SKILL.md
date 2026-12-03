---
name: submodule-ci
description: "CI for a monorepo made of git submodules: stops each PR from running the tests of every module. Use when .gitmodules exists and CI workflows exist at the root, or when the user mentions a submodule bump, a submodule pointer, a CI that runs everything again, a paths: filter, or a slow CI on a monorepo. Without .gitmodules, do nothing."
model: claude-sonnet-5-5
user-invocable: true
type: utilitaire
priority: medium
scope: infra
dependencies:
  - git-workflow
conflicts: []
---

# submodule-ci — CI for a monorepo of submodules

This skill is the single source for the rules "pointer bump" and "root CI versus module CI".
Other files in `~/.claude/` refer to it. They do not copy its text.

## Detection — mandatory, before anything else

Apply this skill **only if** the current repository has a non-empty `.gitmodules` file **and**
CI workflows at the root (`.github/workflows/`, `.gitlab-ci.yml`, and so on).

```bash
test -s .gitmodules && ls .github/workflows .gitlab-ci.yml 2>/dev/null
```

If not, stop. Say "no submodule monorepo, nothing specific to do". Leave the usual behavior of
the other skills unchanged. Never assume a monorepo.

## Why the CI runs everything again

A `paths:` filter sees that a submodule SHA changed. It does not see if the useful content
changed. Typical causes:

1. One commit bumps all pointers at once, so all filters become active.
2. A shared module (`shared`, `common`, `core`) is listed in full in the filter of all workflows.
3. Cross-cutting workflows (secret scan, audit) have no trigger filter.

## The four principles

### A. Bump only what changed

Before any bump, list the gitlinks that really changed. Then bump only those:

```bash
git submodule foreach --quiet 'echo "$sm_path $(git rev-parse HEAD)"'   # checked-out SHA
git ls-tree HEAD <path>                                                 # recorded SHA (mode 160000)
git diff --submodule=short --name-only                                  # modified gitlinks
```

Do not bump a submodule when its checked-out SHA equals its recorded SHA. There is no default
"bump all". The existing rule stays: one bump per batch, at the end of the batch. To include
only one pointer among several modified pointers, use the `ship-chain` skill, section "Bump one
submodule pointer only".

### B. Module tests run in the module repository

When possible, the test workflow of a module lives **in the module repository**. That repository
fetches its own dependencies (for example the shared module, as a checkout or a package). The
root repository keeps only the cross-module integration and the cross-cutting scans.

### C. A simple bump is checked, not replayed

For a PR that only bumps a pointer, the root workflow checks that this SHA already has a green CI
in the module repository (forge API, for example `gh api repos/<org>/<module>/commits/<sha>/check-runs`).
Then it replays only the integration. If the SHA has no green CI, the workflow fails with a clear
message. It does not continue silently.

### D. Narrow trigger filters

- Filter on the **gitlink** of the module concerned. Never filter on all gitlinks.
- For a shared module, list the **subfolders that are really used**. Do not list the whole module.
- Cross-cutting workflows (secret scan, audit): limit `paths:`, or trigger only on PRs to the
  production branch.

```yaml
on:
  pull_request:
    paths:
      - 'module-a'              # gitlink of the module
      - 'shared/contracts/**'   # subfolder that is really used
```

## Scaffolding a new module

After detection:

- **module is a submodule**: generate the test workflow in the module repository (principle B).
  The root repository only adds the gitlink to the integration.
- **otherwise**: put the workflow at the root, as before (see "New services in a monorepo" in the
  main instruction file).

## Optional input

Root path of the repository (default: current directory). No memorization and no persistence.

## Output and fallback

Report: detection (yes/no), modified gitlinks, workflows affected, proposed filters.
⚠️ If `git` or the forge API is not available: say so, give the commands to run by hand, and
deduce nothing.

## Out of scope

Do not change a workflow of a real project without an explicit request. Propose the diff first.
