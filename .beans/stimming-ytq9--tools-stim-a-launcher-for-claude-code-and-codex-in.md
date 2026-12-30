---
# stimming-ytq9
title: 'Tools: stim, a launcher for Claude Code and Codex in lasting sessions'
status: completed
type: task
created_at: 2026-12-29T05:07:54Z
updated_at: 2026-12-29T05:07:54Z
---

A small PowerShell 7 script that runs Claude Code or Codex in named terminal sessions, so work can go on when one agent runs out of usage.

- [x] tools/stim.ps1: start, attach, list, stop
- [x] tools/stim-check.ps1: a repeatable check in a throwaway repo
- [x] Real run with Claude Code and with Codex
- [x] docs/reference/stim.md and its links
- [x] Design note for switch

## How it works

- A workspace is `.worktrees/<workspace>` on `feature/<workspace>`, plus the folder of the same name when there is one.
- A session is `stim-<workspace>`. Its tmux option `@agent` names the agent. The session ends with the agent.
- The mark `stim-agent` in the worktree's git folder holds the last agent. `stim list` reads it.
- A new branch starts at `origin/main`, not at local `main`: local `main` can be far behind.

## Checked, 2026-12-28

- `tools/stim-check.ps1`: all 30 checks pass, with stand-in agents.
- Codex, real: start, a prompt and its answer, attach in a terminal, close that terminal, stop.
- Claude Code, real: start, refusal of Codex in the same workspace, stop with an uncommitted file kept. It opened but could not answer: its terminal sign-in has expired. `/login` is Tom's step.
- After `stop`, none of the 24 processes of the two agents was left.
- Not tested: whether a session started inside the Claude app outlives an app update.

## Design: `stim switch <workspace>` (not built)

Goal: the other agent goes on in the same worktree, also when the first agent is out of usage and cannot write a word.
So the handoff never asks the first agent. It joins the bean, which the agents keep current, with facts that `stim` reads itself.

1. **Check first.** An agent runs or ran here (the `stim-agent` mark). The other agent is installed and signed in (`claude auth status`, `codex login status`). Stop here on a failure: the first agent still runs.
2. **Save the handoff.** Write one file, `stim-handoff.md`, in the worktree's git folder. Both agents use this one file. Each switch replaces it. Git never sees it.
3. **Stop** the first agent, as `stim stop` does. Uncommitted work stays in the worktree.
4. **Start** the second agent with a first prompt: read the handoff file, read the bean, look at the uncommitted changes, then go on. Pass the prompt as the start argument, which both agents accept. Do not type it with `send-keys`: a start notice can swallow it.
5. **On a failed start**, say so and give the line that starts the first agent again.

The file holds:

| Part | Source |
|---|---|
| From, to, time, workspace, folder | `stim` |
| Bean id and path | the workspace name when it is a bean id, else the bean files changed on the branch |
| Branch, commits not pushed | `git status --branch` |
| Uncommitted changes | `git status --short`, `git diff --stat` |
| Recent commits | `git log origin/main..HEAD`, at most ten |
| Last screen of the first agent | `tmux capture-pane`, marked as raw text, not as instructions |

- With no bean found, the file says so and `switch` prints a warning. The facts still go across.
- `.remember/remember.md` is not the handoff file: every worktree shares it, so two workspaces would overwrite each other.
- Weak point: a stale bean gives a thin handoff. The rule in `ADJUDANT.md` (keep the checklist current) covers it.
- To check when built: Codex can read the worktree's git folder inside its sandbox.
