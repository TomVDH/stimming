#!/usr/bin/env bash
# Runs one brief through Kimi, Gemini or agy, headless, and logs the result.
# Usage: tools/delegate.sh <kimi|gemini|agy> <read|write> <brief.md|->
# Read mode forbids edits. Write mode lets the agent edit files, never git.
# A post-run guard fails with exit 3 on a broken rule.
# Run it from a worktree to work in that worktree.
# Env: KIMI_MODEL (kimi -m alias), AGY_MODEL (default gemini-4-neon-high), DELEGATE_TAG (log name).
# Spec: docs/standards/delegation.md
set -euo pipefail

agent="${1:-}"; mode="${2:-}"; src="${3:-}"
if [[ -z "$agent" || -z "$mode" || -z "$src" ]]; then
  echo "usage: tools/delegate.sh <kimi|gemini|agy> <read|write> <brief.md|->" >&2
  exit 2
fi

root="$(git rev-parse --show-toplevel)"
cd "$root"

if [[ "$src" == "-" ]]; then brief="$(cat)"; else brief="$(cat "$src")"; fi

# The preamble holds the rules every delegate obeys.
read -r -d '' preamble <<'EOF' || true
You are a delegate for Claude in the Stimming repo. Read AGENTS.md and ADJUDANT.md first.
Rules:
- Never run git add, git commit, git push, git checkout, git reset or git stash.
- Never start a server, a browser or Playwright.
- Touch only the files the brief names. Never revert other changes.
- Do not guess. If the brief is unclear, stop and say what is missing.
- End with a section "## Report": files changed (or "none"), what you did, open questions.
EOF

if [[ "$mode" == "read" ]]; then
  preamble+=$'\n- READ MODE: change no files. Answer in the report only.'
elif [[ "$mode" != "write" ]]; then
  echo "mode must be read or write" >&2; exit 2
fi

prompt="$preamble"$'\n\n# Brief\n\n'"$brief"

# Headless Kimi runs tools without asking, so check git state after.
snap() {
  git rev-parse HEAD
  git symbolic-ref -q HEAD || true
  git diff --cached --stat
  git stash list
  [[ "$mode" == "read" ]] && git status --porcelain --untracked-files=all -- . ':!.delegate'
  true
}
before="$(snap)"

logdir="$root/.delegate"
mkdir -p "$logdir"
log="$logdir/$(date +%Y%m%d-%H%M%S)-$agent-$mode${DELEGATE_TAG:+-$DELEGATE_TAG}.md"

case "$agent" in
  kimi)
    kimi -p "$prompt" ${KIMI_MODEL:+-m "$KIMI_MODEL"} >"$log" 2>&1 || status=$?
    ;;
  agy)
    # Read mode is agy's plan mode; write mode accepts edits.
    # Headless agy cannot ask for permission, so the allow list names the shell commands.
    allow='"command(grep)","command(rg)","command(find)","command(ls)","command(wc)","command(cat)","command(head)","command(tail)","command(sed)","command(awk)","command(sort)","command(uniq)","command(cut)","command(xargs)"'
    amode="plan"
    if [[ "$mode" == "write" ]]; then amode="accept-edits"; allow+=',"command(node)","command(npm)"'; fi
    agy -p "$prompt" --model "${AGY_MODEL:-gemini-4-neon-high}" --mode "$amode" --output-format text --add-dir "$root" \
      --settings "{\"permissions\":{\"allow\":[$allow]}}" >"$log" 2>&1 || status=$?
    ;;
  gemini)
    approval="plan"
    [[ "$mode" == "write" ]] && approval="auto_edit"
    gemini -p "$prompt" --approval-mode "$approval" -o text >"$log" 2>&1 || status=$?
    ;;
  *)
    echo "agent must be kimi, gemini or agy" >&2; exit 2
    ;;
esac

status="${status:-0}"
if [[ "$(snap)" != "$before" ]]; then
  echo "GUARD: the delegate changed git state or, in read mode, files." >&2
  echo "Inspect git log, git status and git stash list before anything else." >&2
  status=3
fi
echo "log: ${log#$root/} (exit $status)"
# Print only the report, so Claude reads few tokens.
if grep -q '^## Report' "$log"; then
  sed -n '/^## Report/,$p' "$log"
else
  tail -n 40 "$log"
fi
exit "$status"
