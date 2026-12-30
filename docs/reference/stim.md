# Run an agent in a session that stays open

`stim` runs Claude Code or Codex in a named tmux session, one agent per workspace.
Close the terminal and the agent keeps running. Attach again to go on.

## Commands

| Command | What it does |
|---|---|
| `stim start <workspace> <claude\|codex>` | Starts the agent. Makes the worktree if there is none. |
| `stim attach <workspace>` | Opens the session. Press Ctrl+B, then D, to leave it running. |
| `stim list` | Shows workspace, agent, running or not, uncommitted changes and branch. |
| `stim stop <workspace>` | Ends the session. The worktree, the branch and uncommitted work stay. |

Example:

```powershell
stim start depanneur codex
stim attach depanneur
stim stop depanneur
```

## Set up

Needs PowerShell 7 and `tmux` (psmux on Windows). Sign in to each agent once: run `claude`, then `/login`; run `codex login`.
To type `stim` from any folder, add this line to your PowerShell profile:

```powershell
function stim { & 'E:\dev\stimming\tools\stim.ps1' @args }
```

Without that line, run `.\tools\stim.ps1` from the repo.

## Workspaces

- A workspace is the worktree `.worktrees/<workspace>`. Give a bean id or a toy folder name.
- A new worktree gets the branch `feature/<workspace>`. It starts at `origin/main`, or at that branch when it exists here or on GitHub.
- An existing worktree in `.worktrees/` keeps its branch. `stim` does not use worktrees in other places.
- When the repo has a folder with the workspace name, the agent starts in that folder.
- A misspelled name makes a new worktree. Check the name first.
- `stim list` shows only workspaces that `stim` started.

## Limits

- `start` refuses when an agent already runs in that workspace. It sees only agents that `stim` started.
- The session ends when the agent quits. `stim start` opens a new chat; `claude --continue` and `codex resume` hold the old one.
- An agent may ask something on its first screen, such as an update or folder trust. Attach and answer.
- `stim` adds no flags. Each agent keeps its own permission settings.
- Start long sessions from Windows Terminal or WezTerm. A session started inside the Claude app may end when the app updates (not tested). A restart of the PC ends every session.

## Check it

`pwsh tools/stim-check.ps1` tests every command in a throwaway repo with stand-in agents. It takes about a minute.
