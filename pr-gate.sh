#!/usr/bin/env bash
# pr-gate.sh — run the local checks of a repository. If ALL checks pass, write
# a stamp linked to the SHA of HEAD. The pre-tool-use.sh hook (section 4)
# refuses `git push` and pull request creation until this stamp exists for the
# current HEAD. A new commit makes the stamp invalid: run this script again.
#
# Usage: bash pr-gate.sh        (from anywhere inside the repository)
#
# Checks, in this order:
#   1. .claude/pr-checks.json of the repository: {"checks": ["cmd", ...]}
#      An empty list is valid only with a non-empty "reason" field.
#   2. Otherwise, auto-detection: package.json (test, lint), composer.json
#      (test), pytest, dotnet.
#   3. Otherwise, refusal: the repository must declare its checks.
#
# No environment variable skips these checks. This is intentional.
set -uo pipefail

fail() { echo "pr-gate refused: $1" >&2; shift; for l in "$@"; do echo "$l" >&2; done; exit 1; }

ROOT=$(git rev-parse --show-toplevel 2>/dev/null) \
  || fail "this folder is not a git repository." "Fix: go to the repository, then run pr-gate.sh again."
cd "$ROOT" || exit 1
GITDIR=$(git rev-parse --absolute-git-dir)
HEAD_SHA=$(git rev-parse HEAD 2>/dev/null) \
  || fail "the repository has no commit." "Fix: make a commit, then run the checks."
STAMP_DIR="$GITDIR/claude-pr-gate"
SELF_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

# The stamp must describe exactly the HEAD that was tested. A modified or
# untracked file could make a test pass that CI (which sees commits only)
# would not pass.
if [ -n "$(git status --porcelain)" ]; then
  git status --short >&2
  fail "the working tree is not clean." \
    "Cause: the checks must test exactly what is pushed." \
    "Fix: commit or remove the changes listed above, then run pr-gate.sh again."
fi

# ─── Resolve the checks ──────────────────────────────────────────────────────
RESOLVED=$(node - "$ROOT" <<'NODE'
const fs = require('fs'), path = require('path');
const root = process.argv[2];
const out = (k, v) => console.log(k + '\t' + v);
const fail = (m) => { console.error(m); process.exit(2); };
const f = path.join(root, '.claude', 'pr-checks.json');
if (fs.existsSync(f)) {
  let j;
  try { j = JSON.parse(fs.readFileSync(f, 'utf8')); }
  catch (e) { fail('.claude/pr-checks.json: invalid JSON (' + e.message + ').'); }
  if (!j || !Array.isArray(j.checks)) fail('.claude/pr-checks.json: "checks" must be an array of commands.');
  if (j.checks.some((c) => typeof c !== 'string' || !c.trim())) fail('.claude/pr-checks.json: each check must be a non-empty command.');
  if (j.checks.length === 0) {
    if (typeof j.reason !== 'string' || !j.reason.trim()) fail('.claude/pr-checks.json: "checks" is empty. Add a non-empty "reason" field that explains why nothing is tested.');
    out('NONE', j.reason.trim());
  } else j.checks.forEach((c) => out('CHECK', c));
  process.exit(0);
}
const has = (n) => fs.existsSync(path.join(root, n));
const readJson = (n) => { try { return JSON.parse(fs.readFileSync(path.join(root, n), 'utf8')); } catch { return null; } };
let found = 0;
const pkg = readJson('package.json');
if (pkg && pkg.scripts) {
  if (pkg.scripts.test && !/no test specified/.test(pkg.scripts.test)) { out('CHECK', 'npm test'); found++; }
  if (pkg.scripts.lint) { out('CHECK', 'npm run lint'); found++; }
}
const comp = readJson('composer.json');
if (comp && comp.scripts && comp.scripts.test) { out('CHECK', 'composer test'); found++; }
if (has('pytest.ini') || (has('pyproject.toml') && /\[tool\.pytest/.test(fs.readFileSync(path.join(root, 'pyproject.toml'), 'utf8')))) { out('CHECK', 'python -m pytest'); found++; }
if (fs.readdirSync(root).some((n) => /\.(sln|slnx)$/.test(n))) { out('CHECK', 'dotnet test'); found++; }
if (!found) fail('No check detected.');
NODE
) || fail "no usable check for this repository." \
    "Cause: the repository does not declare its checks, and none was detected." \
    "Fix: create .claude/pr-checks.json, for example {\"checks\": [\"npm test\"]}, or {\"checks\": [], \"reason\": \"...\"} if nothing is testable."

CHECKS=()
NONE_REASON=""
while IFS=$'\t' read -r kind val; do
  case "$kind" in
    CHECK) CHECKS+=("$val") ;;
    NONE) NONE_REASON="$val" ;;
  esac
done <<< "$RESOLVED"

# ─── Run the checks ──────────────────────────────────────────────────────────
rm -f "$STAMP_DIR/$HEAD_SHA"
for c in "${CHECKS[@]+"${CHECKS[@]}"}"; do
  echo "▶ $c"
  if ! bash -c "$c"; then
    fail "the check \"$c\" failed." \
      "Cause: the pushed code would break CI." \
      "Fix: fix the product (never the test), commit, then run pr-gate.sh again."
  fi
done
[ -n "$NONE_REASON" ] && echo "No test declared. Reason: $NONE_REASON"

# ─── Test integrity (reuses fix-until-green) ─────────────────────────────────
INTEGRITY=""
for p in "$SELF_DIR/skills/fix-until-green/scripts/integrity.mjs" \
         "$SELF_DIR/../skills/fix-until-green/scripts/integrity.mjs" \
         "$SELF_DIR/../.agents/skills/fix-until-green/scripts/integrity.mjs"; do
  [ -f "$p" ] && INTEGRITY="$p" && break
done
BASE=""
for ref in origin/develop origin/main origin/master; do
  if git rev-parse --verify --quiet "$ref" >/dev/null; then BASE=$(git merge-base HEAD "$ref" 2>/dev/null) && break; fi
done
if [ -n "$INTEGRITY" ] && [ -n "$BASE" ]; then
  node "$INTEGRITY" check --base "$BASE" --root "$ROOT"
  case $? in
    0) ;;
    3) fail "tests were deleted, disabled, or weakened." \
         "Cause: a green suite obtained by weakening the tests proves nothing." \
         "Fix: fix the product, restore the tests, then run pr-gate.sh again." ;;
    4) echo "⚠️ Test changes need a justification in the PR (see above)." >&2 ;;
    *) echo "⚠️ Integrity guard unavailable (internal error). Skipped." >&2 ;;
  esac
else
  echo "⚠️ Integrity guard skipped (base branch or script not found)." >&2
fi

# ─── Stamp ───────────────────────────────────────────────────────────────────
mkdir -p "$STAMP_DIR"
find "$STAMP_DIR" -type f ! -name "$HEAD_SHA" -delete 2>/dev/null
{
  echo "sha=$HEAD_SHA"
  echo "date=$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "checks=${#CHECKS[@]}"
} > "$STAMP_DIR/$HEAD_SHA"
echo "✓ Checks passed on ${HEAD_SHA:0:9}. Push and pull request creation are allowed for this commit."
