---
name: git-workflow
description: "Installs the standard Git workflow in a project — commit-msg and pre-commit hooks, README Git Workflow section, optional commitlint + Husky, GitHub branch protection recommendations. Auto-invoke on: new git project, configure git workflow, install git hooks, conventional commits, branch protection, husky, commitlint."
model: claude-sonnet-5-5
user-invocable: true
type: utility
priority: medium
scope: cross
dependencies: []
conflicts: []
---

# /git-workflow — Standard Git Workflow Installation

Installs local Git protections and documents the workflow in the current project.

## Workflow

### Step 0 — Bootstrapping an empty repo

If `git rev-parse --git-dir` fails, or the repo exists but has no base branch yet (`main`/
`develop` missing), the protected-branches + PR convention doesn't apply yet: there is no target
branch to open a PR against, and the `pre-commit`/`pre-tool-use` hook that blocks direct pushes
to `main`/`develop` also blocks this very first bootstrap, since it has no usable exemption from
a single isolated tool call (`GIT_ALLOW_PROTECTED_PUSH=1` must exist in the **hook's** own
environment, not just in the command).

The only practical path to bootstrap an empty GitHub repo, without going through the hook:

```bash
# Announce this explicitly to the user before using this path — it bypasses the
# branch-protection hook.
gh api repos/<owner>/<repo>/git/refs -f ref='refs/heads/main' -f sha='<first-commit-sha>'
gh api repos/<owner>/<repo>/git/refs -f ref='refs/heads/develop' -f sha='<first-commit-sha>'
gh api repos/<owner>/<repo> -X PATCH -f default_branch=main
```

Caution: pushing any branch other than `main` first on an empty repo makes it the repo's default
branch automatically — fix that with the last command above once `main` exists. After that, GitHub
carries only `main` and `develop` (ADR 0079).

### Step 1 — Detect project state

```bash
# Check we're in a Git repo
git rev-parse --git-dir 2>/dev/null

# Check existing branches
git branch -a

# Check if package.json exists (for Husky)
ls package.json 2>/dev/null
```

If there's no Git repo: offer `git init` + creating `main` and `develop` branches.

If `.gitmodules` exists and is not empty: list the modified gitlinks before any pointer bump (`submodule-ci` skill). Otherwise, nothing specific to do.

### Step 2 — Ask about scope via AskUserQuestion

```
/git-workflow — Installation:

What should be installed?

[ ] commit-msg hook   — validates the Conventional Commits format
[ ] pre-commit hook   — blocks commits on main
[ ] README section    — documents the workflow in README.md
[ ] commitlint + Husky — automatic message linting (requires npm)
[ ] Install everything — recommended

Branches to protect locally: main, develop (or other?): ___
```

### Step 3 — `commit-msg` hook (Conventional Commits)

Create `.git/hooks/commit-msg`:

```bash
#!/bin/sh
# Validates the Conventional Commits format
# Allowed types: feat, fix, refactor, docs, test, chore, style, perf, ci, build, revert

COMMIT_MSG_FILE="$1"
COMMIT_MSG=$(cat "$COMMIT_MSG_FILE")

# Ignore merge commits and amends
if echo "$COMMIT_MSG" | grep -qE "^(Merge |Revert )"; then
    exit 0
fi

PATTERN="^(feat|fix|refactor|docs|test|chore|style|perf|ci|build|revert)(\(.+\))?: .{1,72}$"

if ! echo "$COMMIT_MSG" | grep -qE "$PATTERN"; then
    echo ""
    echo "❌ Commit message doesn't follow the Conventional Commits format."
    echo ""
    echo "   Expected format: type(scope): short description"
    echo "   Allowed types: feat, fix, refactor, docs, test, chore, style, perf, ci, build, revert"
    echo ""
    echo "   Valid examples:"
    echo "     feat(auth): add JWT authentication"
    echo "     fix(api): handle null response from external service"
    echo "     docs(readme): update installation steps"
    echo ""
    echo "   Your message: $COMMIT_MSG"
    echo ""
    exit 1
fi

exit 0
```

```bash
chmod +x .git/hooks/commit-msg
```

### Step 4 — `pre-commit` hook (block main)

Create `.git/hooks/pre-commit`:

```bash
#!/bin/sh
# Blocks direct commits on main — main receives code only through the develop -> main PR.
# develop stays committable: the work is integrated there locally (ADR 0079).

BRANCH=$(git symbolic-ref --short HEAD 2>/dev/null)

if [ "$BRANCH" = "main" ] || [ "$BRANCH" = "master" ]; then
    echo ""
    echo "❌ Direct commit on '$BRANCH' is forbidden."
    echo ""
    echo "   → Work in develop (or a local work branch):"
    echo "     git checkout develop"
    echo "     git pull origin develop"
    echo ""
    exit 1
fi

exit 0
```

```bash
chmod +x .git/hooks/pre-commit
```

### Step 5 — commitlint + Husky (if package.json is present)

```bash
# Install
npm install --save-dev @commitlint/cli @commitlint/config-conventional husky

# Initialize Husky
npx husky init

# commit-msg hook via Husky
echo "npx --no -- commitlint --edit \$1" > .husky/commit-msg
chmod +x .husky/commit-msg
```

Create `commitlint.config.js` at the root:

```js
/** @type {import('@commitlint/types').UserConfig} */
export default {
    extends: ['@commitlint/config-conventional'],
    rules: {
        'type-enum': [2, 'always', [
            'feat', 'fix', 'refactor', 'docs', 'test',
            'chore', 'style', 'perf', 'ci', 'build', 'revert'
        ]],
        'subject-case': [2, 'always', 'lower-case'],
        'subject-full-stop': [2, 'never', '.'],
        'header-max-length': [2, 'always', 72],
        'body-max-line-length': [1, 'always', 100],
    },
};
```

Add to `package.json`:

```json
{
    "scripts": {
        "prepare": "husky"
    }
}
```

### Step 6 — "Git Workflow" README section

Add to `README.md` (create it if absent):

```markdown
## Git Workflow

### Branch strategy

| Branch | Role | Direct push |
|---------|------|-------------|
| `main` | Production | ❌ Never a direct push — only through the `develop` → `main` PR |
| `develop` | Integration | ✅ Pushed from `develop`, local checks green |
| `feature/*` · `bugfix/*` · `hotfix/*` | Work items | 🏠 Local only, never pushed |

GitHub carries only `develop` and `main`.

### Work

```bash
# Always start from an up-to-date develop
git checkout develop
git pull origin develop

# Local work branch (optional)
git checkout -b feature/my-feature
```

### Deliver a batch

```bash
# Commit on the work branch
git add .
git commit -m "feat(scope): short description"

# Integrate locally into develop
git checkout develop
git merge --no-ff feature/my-feature

# Local checks on develop (mandatory: the hook refuses push and PR without this stamp)
bash ~/.claude/pr-gate.sh

# Push develop, then open ONE develop -> main PR (only if the checks are green)
git push origin develop
gh pr create --base main --head develop
```

After the PR merge: `git fetch origin && git checkout develop && git merge --ff-only origin/main`.

### Commit convention

Format: `type(scope): short description`

| Type | Usage |
|------|-------|
| `feat` | New feature |
| `fix` | Bug fix |
| `refactor` | Refactoring with no functional change |
| `docs` | Documentation only |
| `test` | Adding or modifying tests |
| `chore` | Maintenance, dependencies, config |

Rules:
- Imperative present tense (`add` not `added`)
- No capital letter at the start
- No trailing period
- 72 characters max

### Strict rules

- ❌ `git push origin main` — **forbidden**
- ❌ Push of any branch other than `develop` — **forbidden** (work branches stay local)
- ❌ Open a PR from any branch other than `develop` — **forbidden**
- ✅ `git push origin develop` from `develop`, after local integration
- ✅ One single PR for each batch: `develop` → `main`, `--base main --head develop`
- ✅ No `git push` and no PR without a passing `bash ~/.claude/pr-gate.sh` on the current commit — **no exemption**; a repository declares its checks in `.claude/pr-checks.json`
- 🧹 A local work branch whose content is in `main` is deleted
```

### Cleanup of merged branches

Permanent convention (see "Cleanup of merged branches" in the main instruction file). Delete without
asking a **local** `feature/*` / `bugfix/*` / `hotfix/*` work branch whose content is in
`origin/main`. List first, delete after:

```bash
git fetch --prune origin
for b in $(git for-each-ref --format='%(refname:short)' 'refs/heads/feature/*' \
    'refs/heads/bugfix/*' 'refs/heads/hotfix/*'); do
  git merge-base --is-ancestor "$b" origin/main && echo "$b"
done
```

Show this list, then for each branch run `git branch -d <branch>` (never `-D`). Never touch
`main`, `develop`, the current branch or the branch of another author. A work branch still on
GitHub (left over from the old workflow) and merged into `main` is deleted with
`git push origin --delete <branch>`.

If `-d` refuses (HEAD is on another branch, remote tracking deleted): prove the merge with `gh pr list --state merged --head <branch>` or by content equality with `origin/main`, show the proof, then ask for explicit approval of `-D` with AskUserQuestion. Do not leave the branch silently. Do not force without approval.

### Step 7 — GitHub Branch Protection recommendations

Display the settings to configure on GitHub:

```
📋 GitHub Configuration — Branch Protection Rules

For the main branch (Settings → Branches → Add rule):
  ✅ Require a pull request before merging
  ✅ Require approvals (1 minimum)
  ✅ Require status checks to pass before merging
  ✅ Restrict who can push to matching branches

For the develop branch:
  ❌ No "Require a pull request" — develop is pushed directly (ADR 0079 workflow)
  ✅ Allow force pushes disabled, deletions disabled

Recommended options (main):
  ✅ Do not allow bypassing the above settings
  ❌ Allow force pushes — disable
  ❌ Allow deletions — disable
```

### Step 8 — Confirmation

Display a summary of what was installed:

```
✅ Git workflow installed

Hooks created:
  .git/hooks/commit-msg   — Conventional Commits validation
  .git/hooks/pre-commit   — blocks commits on main

[If Husky]:
  .husky/commit-msg       — commitlint via Husky
  commitlint.config.js    — strict Conventional Commits config

README:
  "Git Workflow" section added

Next steps:
  1. Configure Branch Protection on GitHub (recommendations above)
  2. git checkout develop && git pull origin develop
  3. Work in develop (or a local branch), pr-gate.sh, git push origin develop, one develop -> main PR
```
