#Requires -Version 7
<#
.SYNOPSIS
Checks tools/stim.ps1 with stand-in agents in a throwaway repo.
.DESCRIPTION
Uses real git and real tmux. Never starts Claude Code or Codex.
Run: pwsh tools/stim-check.ps1
#>
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false

$id = 'chk' + (Get-Random -Minimum 10000 -Maximum 99999)
$base = Join-Path ([IO.Path]::GetTempPath()) "stim-$id"
$repo = Join-Path $base 'repo'
$oldPath = $env:PATH
$oldTmux = $env:TMUX
$script:failed = 0

function Test-That([string]$What, [bool]$Ok, [string]$Detail) {
  if ($Ok) { Write-Host "ok    $What"; return }
  $script:failed++
  Write-Host "FAIL  $What`n      $Detail"
}

# Runs stim in its own process and keeps its exit code and text.
function Invoke-Stim {
  $text = (& pwsh -NoProfile -File (Join-Path $repo 'tools/stim.ps1') @args 2>&1 | Out-String).Trim()
  [pscustomobject]@{ Code = $LASTEXITCODE; Text = $text }
}

function Get-Field([string]$Name, [string]$Field) {
  tmux display-message -p -t "=stim-$Name" "#{$Field}" 2>$null
}

function Test-Session([string]$Name) {
  @(tmux list-sessions -F '#{session_name}' 2>$null) -contains "stim-$Name"
}

try {
  # --- A repo with a toy folder, and an origin one commit ahead of main ------
  $bin = Join-Path $base 'bin'
  New-Item -ItemType Directory -Force $bin, "$repo/tools", "$repo/$id" | Out-Null
  Copy-Item (Join-Path $PSScriptRoot 'stim.ps1') "$repo/tools/"
  Set-Content "$bin/claude.cmd" "@echo stand-in claude`r`n@pause >nul"
  Set-Content "$bin/codex.cmd" "@echo stand-in codex`r`n@pause >nul"
  $env:PATH = "$bin;$env:PATH"
  $env:TMUX = $null

  Set-Content "$repo/$id/index.html" 'toy'
  Set-Content "$repo/.gitignore" '.worktrees/'
  git init --quiet -b main $repo
  git -C $repo config user.name check
  git -C $repo config user.email check@example.invalid
  git -C $repo config core.autocrlf false
  git -C $repo add . ; git -C $repo commit --quiet -m one
  git -C $repo commit --quiet --allow-empty -m two
  git init --quiet --bare "$base/origin.git"
  git -C $repo remote add origin "$base/origin.git"
  git -C $repo push --quiet origin main "main:feature/$id-far"
  $tip = git -C $repo rev-parse main
  # A branch that is gone from origin, with its local copy left behind.
  git -C $repo push --quiet origin "main~1:refs/heads/feature/$id-gone"
  git -C "$base/origin.git" update-ref -d "refs/heads/feature/$id-gone"
  git -C $repo reset --quiet --hard HEAD~1
  $tree = "$repo/.worktrees/$id"

  # --- Bad input -------------------------------------------------------------
  $r = Invoke-Stim start '../x' claude
  Test-That 'a path is not a workspace name' ($r.Code -eq 1 -and $r.Text -match 'not a valid name') $r.Text
  $r = Invoke-Stim start $id gemini
  Test-That 'an unknown agent is refused' ($r.Code -eq 1 -and -not (Test-Path $tree)) $r.Text
  $r = Invoke-Stim attach $id
  Test-That 'attach needs a running session' ($r.Code -eq 1 -and $r.Text -match 'nothing is running') $r.Text
  $r = Invoke-Stim stop $id
  Test-That 'stop needs a running session' ($r.Code -eq 1 -and $r.Text -match 'nothing is running') $r.Text

  # --- Start -----------------------------------------------------------------
  $r = Invoke-Stim start $id claude
  Test-That 'start runs' ($r.Code -eq 0 -and (Test-Session $id)) $r.Text
  Test-That 'the worktree is on feature/<workspace>' ((git -C $tree branch --show-current) -eq "feature/$id") $r.Text
  Test-That 'the branch starts at origin/main' ((git -C $tree rev-parse HEAD) -eq $tip) $r.Text
  Test-That 'the branch does not track main' (-not (git -C $repo config "branch.feature/$id.merge")) 'it tracks main'
  $folder = Get-Field $id 'pane_current_path'
  Test-That 'the agent starts in the toy folder' ($folder -match "\.worktrees[\\/]$id[\\/]$id$") $folder
  $screen = tmux capture-pane -p -t "=stim-$id" | Out-String
  Test-That 'the right agent is on screen' ($screen -match 'stand-in claude') $screen

  # --- One agent at a time ---------------------------------------------------
  $r = Invoke-Stim start $id codex
  Test-That 'a second agent is refused by name' ($r.Code -eq 1 -and $r.Text -match 'claude is already running') $r.Text
  $r = Invoke-Stim start $id.ToUpper() codex
  Test-That 'capital letters do not get around it' ($r.Code -eq 1 -and $r.Text -match 'already running') $r.Text

  # --- List ------------------------------------------------------------------
  Set-Content "$tree/unsaved.txt" 'keep me'
  git -C $repo worktree add --quiet -b other "$repo/.worktrees/$id-other" main
  $r = Invoke-Stim list
  Test-That 'list shows the row' ($r.Text -match "(?m)^$id\s+claude\s+yes\s+1\s+feature/$id\s*$") $r.Text
  Test-That 'list leaves out worktrees stim never used' ($r.Text -notmatch "$id-other") $r.Text

  # --- Attach, from inside a second terminal ---------------------------------
  # Without these two variables, psmux sees a plain terminal.
  $plain = '$env:TMUX = $null; $env:PSMUX_SESSION = $null'
  tmux new-session -d -s "host-$id" -- pwsh -NoProfile -Command "$plain; & '$repo/tools/stim.ps1' attach $id"
  $seen = 0
  foreach ($try in 1..20) {
    $seen = [int](Get-Field $id 'session_attached')
    if ($seen) { break }
    Start-Sleep -Milliseconds 500
  }
  Test-That 'attach opens the session' ($seen -ge 1) "clients: $seen"
  tmux send-keys -t "=host-$id" C-b
  tmux send-keys -t "=host-$id" d
  Start-Sleep 2
  $seen = [int](Get-Field $id 'session_attached')
  Test-That 'Ctrl+B then D leaves the session running' ($seen -eq 0 -and (Test-Session $id)) "clients: $seen"
  tmux kill-session -t "=host-$id" 2>$null

  # --- Stop ------------------------------------------------------------------
  $r = Invoke-Stim start "$id-far" codex
  Test-That 'a branch on origin is tracked' ((git -C "$repo/.worktrees/$id-far" rev-parse --abbrev-ref '@{u}') -eq "origin/feature/$id-far") $r.Text
  $agentPid = [int](Get-Field $id 'pane_pid')
  $r = Invoke-Stim stop $id
  Start-Sleep 1
  Test-That 'stop ends the session' ($r.Code -eq 0 -and -not (Test-Session $id)) $r.Text
  Test-That 'stop ends the agent' ($agentPid -and -not (Get-Process -Id $agentPid -ErrorAction Ignore)) "pid $agentPid"
  Test-That 'stop leaves a workspace with a longer name alone' (Test-Session "$id-far") $r.Text
  Test-That 'stop keeps uncommitted work' ((Get-Content "$tree/unsaved.txt") -eq 'keep me') 'the file is gone'
  Test-That 'stop keeps the branch' ([bool](git -C $repo branch --list "feature/$id")) 'the branch is gone'
  $r = Invoke-Stim list
  Test-That 'list shows it stopped' ($r.Text -match "(?m)^$id\s+claude\s+no\s+1\s") $r.Text

  # --- Reuse -----------------------------------------------------------------
  $r = Invoke-Stim start $id codex
  $list = (Invoke-Stim list).Text
  Test-That 'the other agent can take over the worktree' ($r.Code -eq 0 -and $list -match "(?m)^$id\s+codex\s+yes\s+1\s") "$($r.Text)`n$list"
  $r = Invoke-Stim start "$id-other" claude
  Test-That 'an existing worktree keeps its branch' ($r.Code -eq 0 -and (git -C "$repo/.worktrees/$id-other" branch --show-current) -eq 'other') $r.Text
  New-Item -ItemType Directory "$repo/.worktrees/$id-plain" | Out-Null
  $r = Invoke-Stim start "$id-plain" claude
  Test-That 'a plain folder is not taken over' ($r.Code -eq 1 -and $r.Text -match 'not a git worktree') $r.Text

  # --- Leftovers -------------------------------------------------------------
  $r = Invoke-Stim start "$id-gone" claude
  Test-That 'a branch deleted on origin is not used' ((git -C "$repo/.worktrees/$id-gone" rev-parse HEAD) -eq $tip) $r.Text
  # Git leaves this same state when it is cut off.
  git -C $repo worktree add --quiet --no-checkout --lock --reason initializing -b "feature/$id-half" "$repo/.worktrees/$id-half" main
  $r = Invoke-Stim start "$id-half" claude
  Test-That 'a half-made worktree is refused' ($r.Code -eq 1 -and $r.Text -match 'not complete' -and -not (Test-Session "$id-half")) $r.Text

  # --- An agent that fails ---------------------------------------------------
  $null = Invoke-Stim stop $id
  Set-Content "$bin/codex.cmd" '@exit 1'
  $r = Invoke-Stim start $id codex
  Test-That 'a failed start is reported' ($r.Code -eq 1 -and $r.Text -match 'closed right after') $r.Text
  Set-Content "$bin/codex.cmd" "@ping -n 5 127.0.0.1 >nul`r`n@echo no such model`r`n@ping -n 2 127.0.0.1 >nul`r`n@exit 1"
  $r = Invoke-Stim start $id codex
  Test-That 'a slow failure is reported with its text' ($r.Code -eq 1 -and $r.Text -match 'no such model') $r.Text
}
finally {
  foreach ($name in @(tmux list-sessions -F '#{session_name}' 2>$null)) {
    if ($name -match "^(stim|host)-$id(-|$)") { tmux kill-session -t "=$name" }
  }
  $env:PATH = $oldPath
  $env:TMUX = $oldTmux
  Start-Sleep 1
  Remove-Item -Recurse -Force $base -ErrorAction Continue
}

if ($script:failed) { Write-Host "`n$script:failed check(s) failed."; exit 1 }
Write-Host "`nAll checks passed."
exit 0
