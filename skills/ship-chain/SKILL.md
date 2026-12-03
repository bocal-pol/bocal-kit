---
name: ship-chain
description: "Ship a change end to end with the repository Git workflow (ADR 0079: GitHub carries only develop and main): conventional commit, local integration into develop, green local check, push of develop, one PR from develop to main, merge, then the same chain on the public mirrors (translation, RENAME-MAP, noreply git identity, privacy filter), then cleanup of local work branches. Use when the user says 'commit push PR merge then main', 'and the mirrors too', 'ship it', 'run the full chain', or at the end of a team-dev mode that produced code. Never merges to main without an explicit request in the session."
model: claude-sonnet-5-5
user-invocable: true
argument-hint: "[--repos claude-config,bocal-kit,antigravity-config] [--stop-at develop|main]"
type: utility
priority: high
scope: infra
dependencies:
  - git-workflow
conflicts: []
---

# ship-chain — Chained delivery (develop, main, mirrors)

One fixed sequence, asked again by hand at each delivery: the same calls on three repositories. This skill runs it in order. It stops for a decision before each action that leaves the machine.

## Optional input

- `--repos`: a subset of repositories (default: the repository of the current directory, plus its two mirrors if the change touches the shared surface: `CLAUDE.md`, `skills/`, `agents/`, `install.ps1`, docs).
- `--stop-at develop`: stop after the push of `develop`. Do not open a PR to `main`.

## Stop points (AskUserQuestion)

These actions leave the machine or touch production. Ask before each one. Do not ask if the user already requested it **in this session** for that exact repository:

- push `develop`;
- open the `develop` → `main` PR;
- merge that PR. Never without an explicit request, even if the push of `develop` was approved.

An approval for one repository does not apply to the others.

## Chain, repository by repository

1. **State.** Run `git status` and read the current branch. Start from an up-to-date `develop` (`git pull origin develop`). An isolated work item can live on a **local** work branch `feature/<slug>`. Never push it. Never commit on `main` (call the Skill tool with `git-workflow` if the hooks are missing).
2. **Commit.** Conventional Commits (`type(scope): description`, 72 characters maximum, imperative mood, no final period). No `Co-Authored-By` trailer. No mention of Claude. One commit = one intention.
3. **Local integration.** Run `git checkout develop && git merge --no-ff <branch>` for each work item of the batch. Group the work items: one PR for each batch, not for each work item.
4. **Local check.** On `develop`, run `bash ~/.claude/pr-gate.sh`. It runs all checks of the repository (declared in `.claude/pr-checks.json`) and writes the stamp that the hook requires before any push or PR. No exemption exists. A failure stops the chain. CI is not a test tool, and the PR is opened only if `develop` is green locally. A repository with no declared check is refused: it must declare its checks, or an empty list with a `reason`.
5. **Push `develop`.** Run `git push origin develop`, from `develop` only. The hook refuses a push of any other branch.
6. **PR develop to main.** Run `gh pr create --base main --head develop`, from `develop`. Read `gh pr view <n> --json baseRefName,headRefName`: base `main`, head `develop`.
7. **Merge into main.** Only on an explicit order, after green CI (`statusCheckRollup`) and `mergeable`. Missing CI is reported, not assumed green. A CI failure unrelated to the content is reported before any bypass. Then run `git fetch origin && git merge --ff-only origin/main` on `develop`.
8. **Cleanup.** After `git fetch --prune`, delete with `-d` a **local** work branch whose content is in `origin/main`. List first, delete after. A work branch found on GitHub (left over) and merged into `main` is deleted with `git push origin --delete`. Never `main`, `develop`, the current branch, or another author's branch. If `-d` refuses (HEAD is on another branch, remote tracking deleted): prove the merge with `gh pr list --state merged --head <branch>` or by content equality with `origin/main`, show the proof, then ask for explicit approval of `-D` with AskUserQuestion. Do not leave the branch silently. Do not force without approval.

### Bump one submodule pointer only

Only if `.gitmodules` exists: first list the gitlinks that really changed (`git diff --submodule=short`). Bump only those whose SHA differs from the recorded SHA. Rules and CI: `submodule-ci` skill. Without `.gitmodules`, ignore this section.

If the parent repository has other modified pointers that you do not want to include: `git worktree add --no-checkout <dir> develop`. In `<dir>`, run `git read-tree HEAD` and `git update-index --cacheinfo 160000,<sha>,<Submodule>`. Commit, then remove the worktree. Make one bump per batch, at the end of the batch.

## Public mirrors

Before the first commit in a mirror: `git config --local --get user.email` must be the public `noreply` address of the mirror account. If not, set it **locally in that clone** (never `--global`). The global address of the workstation is institutional and would leak on a public repository.

Port the change, then run steps 1 to 8 on each mirror:

- translate into English (ASD-STE100 for documentation);
- rename according to the mirror `RENAME-MAP.md`; add a row for each new skill or agent;
- remove or generalize identifying content: emails, institutional domains, personal paths, real name outside attribution, secrets;
- note a doubt in the mirror `ANONYMIZATION-NOTES.md` instead of deciding in silence;
- a mechanism with no equivalent in a mirror is reported in its `PORTING-NOTES.md`, not omitted.

The mirror `CONTRIBUTING.md` describes the fork workflow, never direct access.

## Final report

One table: repository · commit pushed to `develop` · `develop` → `main` PR (number, state) · deleted local branches · open points (main merge pending, missing CI, anonymization doubt). Say clearly what is not done.

## ⚠️ Fallback

If `gh` is missing or not authenticated: stop after the push, give the GitHub compare URL and the remaining commands. Do not improvise an API call.
