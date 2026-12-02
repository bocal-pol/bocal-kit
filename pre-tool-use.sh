#!/usr/bin/env bash
# pre-tool-use.sh — PreToolUse hook
#
# Three guardrails:
#   1. No Claude/Anthropic co-authorship in a commit message.
#   2. No direct push to main/master, nor a force-push. GitHub carries only
#      `develop` and `main`: only `develop` is pushed (from develop, checks green),
#      and the only PR is develop → main (section 4).
#   3. No bypassing of git hooks (--no-verify, -n on commit, or a
#      hijacked core.hooksPath).
#   4. No `git push` and no pull request creation unless the local checks
#      passed on the current HEAD (stamp written by pr-gate.sh).
#      NO exemption: GIT_ALLOW_PROTECTED_PUSH does not open this gate.
#
# Claude Code contract: the hook's context arrives as JSON on STDIN
# (fields `tool_name` and `tool_input.command`). No `CLAUDE_TOOL_NAME`
# environment variable is provided.
# Exit codes: 0 = no objection · 2 = BLOCKED, stderr is returned to Claude.
set -uo pipefail

INPUT=$(cat)

# settings.json's matcher already restricts this to shell tools; stay defensive.
TOOL=$(printf '%s' "$INPUT" | sed -n 's/.*"tool_name"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')
case "$TOOL" in
  Bash|PowerShell|"") ;;
  Write|Edit)
    # Anti-forgery: only pr-gate.sh writes the stamp of pr-gate.sh.
    FILE_PATH=$(printf '%s' "$INPUT" | sed -n 's/.*"file_path"[[:space:]]*:[[:space:]]*"\(\([^"\\]\|\\.\)*\)".*/\1/p')
    if printf '%s' "$FILE_PATH" | grep -q 'claude-pr-gate'; then
      echo "Write refused: only pr-gate.sh writes the claude-pr-gate stamp." >&2
      echo "Cause: a forged stamp would fake local checks that did not run." >&2
      echo "Fix: run bash pr-gate.sh. It writes the stamp if the checks pass." >&2
      exit 2
    fi
    exit 0 ;;
  *) exit 0 ;;
esac

# ─── Isolate the actual command ───────────────────────────────────────────────
# `tool_input.command` is a JSON field — extracted so we only grep the
# command itself, never the raw JSON. Without this, a commit message that
# merely TALKS ABOUT a dangerous flag (`git commit -m "docs: explain why
# --no-verify is forbidden"`) gets blocked by the hook itself.
COMMAND=$(printf '%s' "$INPUT" | sed -n 's/.*"command"[[:space:]]*:[[:space:]]*"\(\([^"\\]\|\\.\)*\)".*/\1/p')

# Then strip out everything between quotes (single or double): that's where
# commit messages live, and they must never be mistaken for flags of the
# command itself. Imperfect on a complex nested shell, but enough for the
# two patterns grepped below — not reimplementing a full shell parser here.
SCAN=$(printf '%s' "$COMMAND" | sed -E 's/"[^"]*"//g; s/'"'"'[^'"'"']*'"'"'//g')

# ─── 1. Co-authorship forbidden ───────────────────────────────────────────────
# Rule from CLAUDE.md: single author and contributor on every commit.
# This check deliberately stays on $INPUT (not $SCAN): the co-authorship
# to detect lives precisely INSIDE the quoted commit message.
# Scoped to commands that actually write a message (commit or PR): a plain
# verification command (git log, grep, echo) that MENTIONS the pattern without
# writing it must not be blocked — recurrence observed 2026-10-26, see
# hindsight.md 2026-10-02.
if printf '%s' "$COMMAND" | grep -qE 'git[[:space:]]+commit|gh[[:space:]]+pr[[:space:]]+(create|edit)'; then
  if printf '%s' "$INPUT" | grep -qiE 'co-authored-by[^"]*(claude|anthropic)|generated with \[claude'; then
    echo "Commit refused: it contains a Claude or Anthropic co-authorship line." >&2
    echo "Cause: the repo convention requires a single author." >&2
    echo "Fix: remove the Co-authored-by line and any generation mention." >&2
    exit 2
  fi
fi

# ─── 2. Protected branches and force-push ─────────────────────────────────────
# The separator allows a space and `:` (for `HEAD:main`) but not `/`, so a
# branch named `feature/main-...` doesn't get blocked.
#
# `origin` is a required literal in this pattern, not optional: the rule
# targets the main repo remote, never a secondary mirror-replication remote a
# contributor might have configured locally — pushing main/master/develop to
# such a remote is exactly what a replication mechanism is supposed to do.
#
# Exemption: GIT_ALLOW_PROTECTED_PUSH=1, for history-maintenance operations
# explicitly approved by the user. That's the path to take rather than
# neutralizing this file.
PROTECTED='git[[:space:]]+push([^;&|"]*)[[:space:]:]origin[[:space:]]+(-f[[:space:]]+|--force[[:space:]]+)?(main|master)([[:space:]:"\\]|$)'
FORCE='git[[:space:]]+push([^;&|"]*)(--force([[:space:]]|$)|--force-with-lease|[[:space:]]-f([[:space:]]|$))'

if [ "${GIT_ALLOW_PROTECTED_PUSH:-}" != "1" ]; then
  if printf '%s' "$SCAN" | grep -Eq "$PROTECTED"; then
    echo "Direct push to main refused." >&2
    echo "Cause: main receives code only through the develop → main Pull Request." >&2
    echo "Fix: push develop (local checks green), then open the develop → main PR." >&2
    echo "Deliberate maintenance: re-run the command with GIT_ALLOW_PROTECTED_PUSH=1." >&2
    exit 2
  fi

  if printf '%s' "$SCAN" | grep -Eq "$FORCE"; then
    echo "Force-push refused." >&2
    echo "Cause: a force-push rewrites shared history and can erase a coworker's work." >&2
    echo "Fix: if the rewrite is deliberate, re-run with GIT_ALLOW_PROTECTED_PUSH=1." >&2
    exit 2
  fi
fi

# ─── 3. Bypassing git hooks ────────────────────────────────────────────────────
# `--no-verify` (commit/push), a standalone `-n` on `git commit` (short alias
# for the same flag), and a hijacked `core.hooksPath=` via `-c` or
# `GIT_CONFIG_*`: three ways to silently disable pre-commit/commit-msg/pre-push.
# Exemption: GIT_ALLOW_PROTECTED_PUSH=1 (same lever as the guardrails above —
# deliberate, explicit maintenance remains possible).
NO_VERIFY='git[[:space:]]+(commit|push|merge|cherry-pick|rebase|am)([^;&|"]*)(--no-verify|[[:space:]]-n([[:space:]]|$))'
HOOKS_PATH_OVERRIDE='core\.hookspath[[:space:]]*='

if [ "${GIT_ALLOW_PROTECTED_PUSH:-}" != "1" ]; then
  if printf '%s' "$SCAN" | grep -Eq "$NO_VERIFY"; then
    echo "Command refused: bypassing git hooks (--no-verify / -n)." >&2
    echo "Cause: this flag silently disables pre-commit, commit-msg, or pre-push." >&2
    echo "Fix: address the cause of the hook failure rather than bypassing it." >&2
    echo "Deliberate maintenance: re-run the command with GIT_ALLOW_PROTECTED_PUSH=1." >&2
    exit 2
  fi

  if printf '%s' "$SCAN" | grep -qiE "$HOOKS_PATH_OVERRIDE"; then
    echo "Command refused: hijacking core.hooksPath." >&2
    echo "Cause: redirects git to a different hooks folder, bypassing the repo's own." >&2
    echo "Fix: don't modify core.hooksPath from an automated session." >&2
    echo "Deliberate maintenance: re-run the command with GIT_ALLOW_PROTECTED_PUSH=1." >&2
    exit 2
  fi
fi


# ─── 4. Green local checks are mandatory before push and PR ───────────────────
# Rule: "a PR is created only if the CI checks already pass locally."
# pr-gate.sh runs the checks of the repository and writes a stamp linked to the
# SHA of HEAD. Here, push and PR creation are refused without a valid stamp.
# There is NO exemption variable on purpose (unlike sections 2 and 3).
#
# These are exempt because they do not publish code to test: push of a tag,
# deletion of a remote branch (cleanup after merge), --dry-run.
PUSH='(^|[;&|(`[:space:]])git([[:space:]]+(-C[[:space:]]+[^[:space:]]+|-c[[:space:]]+[^[:space:]]+|--[a-z-]+(=[^[:space:]]*)?))*[[:space:]]+push([[:space:]]|$)'
PR_CREATE='(^|[;&|(`[:space:]])gh[[:space:]]+pr[[:space:]]+create([[:space:]]|$)'
PR_API='(^|[;&|(`[:space:]])gh[[:space:]]+api[[:space:]]([^;&|]*)pulls([[:space:]]|$)([^;&|]*)(-X[[:space:]]*POST|--method[[:space:]=]+POST|[[:space:]]-[fF][[:space:]]|--(raw-)?field)'
PUSH_EXEMPT='push([^;&|]*)([[:space:]](--tags|--delete|-d|--dry-run|-n)([[:space:]]|$)|[[:space:]]origin[[:space:]]+(:|refs/tags/|v[0-9]))'

GATE_TRIGGER=""
if printf '%s' "$SCAN" | grep -Eq "$PUSH" && ! printf '%s' "$SCAN" | grep -Eq "$PUSH_EXEMPT"; then
  GATE_TRIGGER="git push"
elif printf '%s' "$SCAN" | grep -Eq "$PR_CREATE|$PR_API"; then
  GATE_TRIGGER="PR creation"
fi

# Nobody forges the stamp by hand: any command that MENTIONS the folder is
# refused (reading included — nobody needs to read it).
if printf '%s' "$COMMAND" | grep -q 'claude-pr-gate'; then
  echo "Command refused: it touches the claude-pr-gate stamp." >&2
  echo "Cause: this stamp proves that the local checks ran. Only pr-gate.sh writes it." >&2
  echo "Fix: run bash pr-gate.sh from the repository." >&2
  exit 2
fi

if [ -n "$GATE_TRIGGER" ]; then
  # Target repository: `git -C <dir>`, else `cd <dir>`, else the hook cwd.
  JSON_CWD=$(printf '%s' "$INPUT" | sed -n 's/.*"cwd"[[:space:]]*:[[:space:]]*"\(\([^"\\]\|\\.\)*\)".*/\1/p')
  TARGET=$(printf '%s' "$COMMAND" | sed -nE 's/.*[[:space:]]-C[[:space:]]+(\\"|'"'"')?([^[:space:]\\"'"'"']+(\\\\[^[:space:]\\"'"'"']+)*).*/\2/p' | head -1)
  [ -z "$TARGET" ] && TARGET=$(printf '%s' "$COMMAND" | sed -nE 's/(^|.*[;&|[:space:]])cd[[:space:]]+(\\"|'"'"')?([^[:space:]\\"'"'"';&|]+(\\\\[^[:space:]\\"'"'"';&|]+)*).*/\3/p' | head -1)
  [ -z "$TARGET" ] && TARGET="$JSON_CWD"
  TARGET=$(printf '%s' "$TARGET" | sed 's#\\\\#/#g')
  [ -z "$TARGET" ] && TARGET="."

  GATE_GITDIR=$(git -C "$TARGET" rev-parse --absolute-git-dir 2>/dev/null)
  GATE_SHA=$(git -C "$TARGET" rev-parse HEAD 2>/dev/null)
  if [ -z "$GATE_GITDIR" ] || [ -z "$GATE_SHA" ]; then
    echo "Command refused ($GATE_TRIGGER): the target repository was not found." >&2
    echo "Cause: the hook cannot verify that the local checks ran." >&2
    echo "Fix: go to the repository (use a separate cd call), then run bash pr-gate.sh." >&2
    exit 2
  fi
  # develop → main workflow: GitHub carries only `develop` and `main`. Work happens locally,
  # then `develop` is pushed, then one develop → main PR. A push of any other branch, or a PR
  # opened from a branch other than develop, is refused.
  GATE_BRANCH=$(git -C "$TARGET" branch --show-current 2>/dev/null)
  if [ "$GATE_TRIGGER" = "git push" ]; then
    PUSH_ARGS=$(printf '%s' "$SCAN" | sed -nE 's/.*git([[:space:]]+(-C[[:space:]]+[^[:space:]]+|-c[[:space:]]+[^[:space:]]+))*[[:space:]]+push([^;&|]*).*/\3/p' | head -1)
    PUSH_REMOTE=""; PUSH_REF=""
    for tok in $PUSH_ARGS; do
      case "$tok" in -*) continue ;; esac
      if [ -z "$PUSH_REMOTE" ]; then PUSH_REMOTE="$tok"; elif [ -z "$PUSH_REF" ]; then PUSH_REF="$tok"; fi
    done
    if [ -z "$PUSH_REMOTE" ] || [ "$PUSH_REMOTE" = "origin" ]; then
      PUSH_DEST="${PUSH_REF#+}"; PUSH_DEST="${PUSH_DEST##*:}"
      { [ -z "$PUSH_DEST" ] || [ "$PUSH_DEST" = "HEAD" ]; } && PUSH_DEST="$GATE_BRANCH"
      case "$PUSH_DEST" in
        main|master) ;;  # refused above (section 2), except for explicit maintenance
        develop)
          if [ "$GATE_BRANCH" != "develop" ]; then
            echo "Push to develop refused: the current branch is '$GATE_BRANCH'." >&2
            echo "Cause: develop is pushed from develop, after local integration and green checks on this commit." >&2
            echo "Fix: git checkout develop, integrate the work locally, run bash pr-gate.sh, then push." >&2
            exit 2
          fi ;;
        *)
          echo "Push of branch '$PUSH_DEST' refused: GitHub carries only develop and main." >&2
          echo "Cause: a pushed branch starts the CI for nothing; the work is integrated locally into develop." >&2
          echo "Fix: merge the branch into develop locally, run bash pr-gate.sh, then git push origin develop." >&2
          exit 2 ;;
      esac
    fi
  elif [ "$GATE_BRANCH" != "develop" ]; then
    echo "PR creation refused: the current branch is '$GATE_BRANCH'." >&2
    echo "Cause: the only PR of the workflow is develop → main, opened from develop." >&2
    echo "Fix: git checkout develop (checks green, develop pushed), then gh pr create --base main --head develop." >&2
    exit 2
  fi
  if [ ! -f "$GATE_GITDIR/claude-pr-gate/$GATE_SHA" ]; then
    echo "Command refused ($GATE_TRIGGER): the local checks did not pass on this commit." >&2
    echo "Cause: the rule requires the CI checks to pass locally before any push or PR." >&2
    echo "Fix: run bash pr-gate.sh from the repository, fix what fails, then run this command again." >&2
    echo "No exemption exists for this rule." >&2
    exit 2
  fi
fi

exit 0
