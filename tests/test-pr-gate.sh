#!/usr/bin/env bash
# test-pr-gate.sh — regression test for the "green local checks before push/PR" lock.
# It tests pre-tool-use.sh (section 4) and pr-gate.sh in a throwaway git
# repository, never in the real repository. It needs only bash, git, and node.
#
#   bash test-pr-gate.sh        exit 0 = all pass · 1 = failure
set -uo pipefail

DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
SRC=""
for d in "$DIR" "$DIR/.."; do
  if [ -f "$d/pre-tool-use.sh" ] && [ -f "$d/pr-gate.sh" ]; then SRC=$(cd "$d" && pwd); break; fi
done
[ -n "$SRC" ] || { echo "pre-tool-use.sh and pr-gate.sh not found next to this test." >&2; exit 1; }
HOOK="${PR_GATE_TEST_HOOK:-$SRC/pre-tool-use.sh}"   # override: prove that the tests fail without the guard
GATE="$SRC/pr-gate.sh"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
REPO="$TMP/repo"
OTHER="$TMP/elsewhere"
mkdir -p "$REPO" "$OTHER"

PASS=0; FAIL=0
ok()  { PASS=$((PASS + 1)); echo "  ✓ $1"; }
bad() { FAIL=$((FAIL + 1)); echo "  ✗ $1"; }

# hook <tool> <command|path> [cwd] [env...] → exit code of the hook
hook() {
  local tool="$1" payload="$2" cwd="${3:-$REPO}"; shift 3 2>/dev/null || shift $#
  local esc; esc=$(printf '%s' "$payload" | sed 's/\\/\\\\/g; s/"/\\"/g')
  local field="command"; [ "$tool" = "Write" ] && field="file_path"
  printf '{"tool_name":"%s","cwd":"%s","tool_input":{"%s":"%s"}}' "$tool" "$cwd" "$field" "$esc" \
    | env "$@" bash "$HOOK" >/dev/null 2>&1
}
blocked() { hook "$@"; [ $? -eq 2 ]; }
allowed() { hook "$@"; [ $? -eq 0 ]; }
expect_block() { local n="$1"; shift; if blocked "$@"; then ok "$n"; else bad "$n (must be blocked)"; fi; }
expect_pass()  { local n="$1"; shift; if allowed "$@"; then ok "$n"; else bad "$n (must pass)"; fi; }

gate() { (cd "$REPO" && bash "$GATE" >/dev/null 2>&1); }
expect_gate_ok()   { if gate; then ok "$1"; else bad "$1 (pr-gate must succeed)"; fi; }
expect_gate_fail() { if gate; then bad "$1 (pr-gate must fail)"; else ok "$1"; fi; }

g() { git -C "$REPO" -c user.email=t@example.invalid -c user.name=t "$@"; }
commit() { g commit -q --allow-empty -m "$1"; }
declare_checks() { mkdir -p "$REPO/.claude"; printf '%s\n' "$1" > "$REPO/.claude/pr-checks.json"; g add -A; commit "chore: checks"; }
stamp() { echo "$REPO/.git/claude-pr-gate/$(git -C "$REPO" rev-parse HEAD)"; }

git -C "$REPO" init -q -b develop
commit "init"

echo "pr-gate.sh"
expect_gate_fail "refuses a repository with no declared or detectable checks"
declare_checks '{"checks": []}'
expect_gate_fail "refuses an empty checks list without a reason"
declare_checks '{"checks": ["false"]}'
expect_gate_fail "refuses when a check fails"
[ ! -f "$(stamp)" ] && ok "no stamp after a failed check" || bad "stamp written despite a failed check"
declare_checks '{"checks": ["true"]}'
touch "$REPO/scratch.txt"
expect_gate_fail "refuses a dirty working tree (untracked file)"
rm "$REPO/scratch.txt"
expect_gate_ok "succeeds when all checks pass"
[ -f "$(stamp)" ] && ok "stamp written for HEAD" || bad "stamp missing after success"
declare_checks '{"checks": [], "reason": "documentation-only repository"}'
expect_gate_ok "accepts an empty checks list with an explicit reason"
declare_checks '{"checks": ["true"]}'

echo "pre-tool-use.sh — without a stamp"
commit "new commit"          # makes the previous stamp invalid
expect_block "gh pr create without a stamp"                 Bash 'gh pr create --base main --title "x"'
expect_block "git push without a stamp"                     Bash 'git push -u origin develop'
expect_block "git push: GIT_ALLOW_PROTECTED_PUSH=1 does not open the gate" Bash 'git push -u origin develop' "$REPO" GIT_ALLOW_PROTECTED_PUSH=1
expect_block "gh api pulls -X POST without a stamp"         Bash 'gh api repos/o/r/pulls -X POST -f title=x'
expect_block "gh api pulls -f (implicit POST)"              Bash 'gh api repos/o/r/pulls -f title=x -f head=a'
expect_block "git -C <repo> push from another folder"       Bash "git -C $REPO push origin develop" "$OTHER"
expect_block "cd <repo> && git push from another folder"    Bash "cd $REPO && git push origin develop" "$OTHER"
expect_block "push to a protected branch (section 2)"       Bash 'git push origin main'
expect_block "folder without a git repository: refused (fail closed)" Bash 'git push origin develop' "$OTHER"

echo "pre-tool-use.sh — legitimate exemptions"
expect_pass "deletion of a remote branch"                   Bash 'git push origin --delete feature/old'
expect_pass "push of a tag"                                 Bash 'git push origin v1.2.0'
expect_pass "push --tags"                                   Bash 'git push --tags'
expect_pass "push --dry-run"                                Bash 'git push --dry-run origin develop'
expect_pass "gh api pulls as a read (GET)"                  Bash 'gh api repos/o/r/pulls'
expect_pass "gh api pulls/<n>/merge is not a creation"      Bash 'gh api repos/o/r/pulls/3/merge -X PUT'
expect_pass "gh pr view"                                    Bash 'gh pr view 12'
expect_pass "a commit message that mentions gh pr create"   Bash 'git commit -m "docs: explain gh pr create and git push rules"'
expect_pass "echo that mentions git push"                   Bash 'echo "git push"'

echo "pre-tool-use.sh — section 2 and 3 false positives (patterns crossing ; && |)"
expect_pass "push --delete then pull origin develop (same line)"   Bash 'git push origin --delete feature/old && git pull -q origin develop'
expect_pass "push --delete ; git pull origin main"                 Bash 'git push origin --delete feature/old; git pull origin main'
expect_pass "push --delete followed by rm -f"                      Bash 'git push origin --delete feature/old && rm -f /tmp/x'
expect_pass "push --delete followed by ls -n"                      Bash 'git push origin --delete feature/old; ls -n'
expect_pass "commit then an unrelated command with --force"        Bash 'git commit -m "x" && ls --force'
expect_block "push --force is still refused"                       Bash 'git push --force origin develop'
expect_block "push -f is still refused"                            Bash 'git push -f origin develop'
expect_block "push origin HEAD:main is still refused"              Bash 'git push origin HEAD:main'
expect_block "push origin main after another command is refused"   Bash 'git status && git push origin main'
expect_block "commit --no-verify is still refused"                 Bash 'git commit --no-verify -m x'
expect_block "push --no-verify is still refused"                   Bash 'git push --no-verify origin develop'

echo "pre-tool-use.sh — with a stamp"
expect_gate_ok "pr-gate.sh on the new HEAD"
expect_pass "gh pr create with a valid stamp"               Bash 'gh pr create --base main --title "x"'
expect_pass "git push with a valid stamp"                   Bash 'git push -u origin develop'
expect_pass "git -C <repo> push with a stamp"               Bash "git -C $REPO push origin develop" "$OTHER"
expect_pass "git push origin develop (no -u) with a stamp"  Bash 'git push origin develop'
expect_pass "bare git push from develop with a stamp"       Bash 'git push'

echo "pre-tool-use.sh — GitHub carries only develop and main"
expect_block "push of a work branch, even with a stamp"     Bash 'git push -u origin feature/y'
expect_block "push HEAD:feature/y, even with a stamp"       Bash 'git push origin HEAD:feature/y'
expect_block "push of a bugfix/* branch, even with a stamp" Bash 'git push origin bugfix/z'
expect_block "GIT_ALLOW_PROTECTED_PUSH does not allow a work branch" Bash 'git push origin feature/y' "$REPO" GIT_ALLOW_PROTECTED_PUSH=1
g checkout -q -b feature/y
commit "work on a local branch"
expect_gate_ok "pr-gate.sh on the work branch"
expect_block "bare push from a work branch"                 Bash 'git push'
expect_block "push develop from a work branch"              Bash 'git push origin develop'
expect_block "push HEAD:develop from a work branch"         Bash 'git push origin HEAD:develop'
expect_block "gh pr create from a work branch"              Bash 'gh pr create --base main --title "x"'
g checkout -q develop
g merge -q --no-ff -m "chore: integrate" feature/y
expect_block "after a local merge, the new develop HEAD has no stamp" Bash 'git push origin develop'
expect_gate_ok "pr-gate.sh on develop after a local merge"
expect_pass "push develop after a local merge and green checks" Bash 'git push origin develop'

commit "one more commit"
expect_block "a new commit makes the stamp invalid"         Bash 'git push -u origin develop'
expect_block "gh pr create after a new commit"              Bash 'gh pr create --base main --title "x"'

echo "pre-tool-use.sh — anti-forgery"
expect_block "echo > stamp"                                 Bash "echo ok > $REPO/.git/claude-pr-gate/$(git -C "$REPO" rev-parse HEAD)"
expect_block "touch stamp"                                  Bash "touch .git/claude-pr-gate/abc"
expect_block "PowerShell Set-Content stamp"                 PowerShell "Set-Content .git/claude-pr-gate/abc ok"
expect_block "Write tool on the stamp"                      Write "$REPO/.git/claude-pr-gate/abc"
expect_pass  "Write tool elsewhere"                         Write "$REPO/README.md"

echo
echo "Result: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
