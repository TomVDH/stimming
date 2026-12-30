#Requires -Version 7
<#
.SYNOPSIS
Runs Claude Code or Codex in a named terminal session, one per workspace.
.DESCRIPTION
Guide: docs/reference/stim.md
#>
param(
  [Parameter(Position = 0)][string]$Command,
  [Parameter(Position = 1)][string]$Workspace,
  [Parameter(Position = 2)][string]$Agent,
  [Parameter(ValueFromRemainingArguments)][string[]]$Extra
)

$ErrorActionPreference = 'Stop'
# Exit codes are read by hand, so a failed native call never throws.
$PSNativeCommandUseErrorActionPreference = $false

$Agents = 'claude', 'codex'
$Usage = @'
stim start <workspace> <claude|codex>   Start an agent. Makes the worktree if needed.
stim attach <workspace>                 Open the session. Leave it with Ctrl+B, then D.
stim list                               Show each workspace.
stim stop <workspace>                   End the session. Files and branches stay.
'@

function Stop-WithError([string]$Message) {
  [Console]::Error.WriteLine("stim: $Message")
  exit 1
}

function Get-Name([string]$Name) {
  if (-not $Name) { Stop-WithError "give a workspace name.`n$Usage" }
  if ($Name -notmatch '^[A-Za-z0-9][A-Za-z0-9_-]*$') {
    Stop-WithError "'$Name' is not a valid name. Use letters, digits, - and _."
  }
  # Windows paths ignore case, so one folder gets one session name.
  $Name.ToLowerInvariant()
}

# --- Sessions ----------------------------------------------------------------

function Get-Sessions {
  $sessions = @{}
  foreach ($line in @(tmux list-sessions -F '#{session_name}|#{@agent}' 2>$null)) {
    $name, $label = $line -split '\|', 2
    if ($name -like 'stim-*') {
      $sessions[$name.Substring(5)] = $label ? $label : 'unknown'
    }
  }
  $sessions
}

# --- Worktrees ---------------------------------------------------------------

# Every worktree shares the main checkout's git folder.
function Get-Root {
  $common = git -C $PSScriptRoot rev-parse --path-format=absolute --git-common-dir
  if ($LASTEXITCODE) { Stop-WithError 'this script is not inside a git repository.' }
  Split-Path $common -Parent
}

# Returns name, path and branch for each worktree in .worktrees/.
function Get-Worktrees([string]$Root) {
  $base = (Join-Path $Root '.worktrees').Replace('\', '/') + '/'
  $found = @{}
  $path = $null
  foreach ($line in @(git -C $Root worktree list --porcelain)) {
    if ($line -like 'worktree *') {
      $path = $line.Substring(9)
      if ($path -like "$base*" -and (Test-Path -LiteralPath $path)) {
        $name = $path.Substring($base.Length).ToLowerInvariant()
        $found[$name] = [pscustomobject]@{ Path = $path; Branch = '(none)'; Partial = $false }
      } else { $path = $null }
    } elseif ($path -and $line -like 'branch *') {
      $found[$name].Branch = $line.Substring(7) -replace '^refs/heads/'
    } elseif ($path -and $line -eq 'locked initializing') {
      # Git holds this lock until every file is written.
      $found[$name].Partial = $true
    }
  }
  $found
}

function New-Worktree([string]$Root, [string]$Name) {
  $path = Join-Path $Root ".worktrees/$Name"
  if (Test-Path -LiteralPath $path) {
    Stop-WithError "$path exists but is not a git worktree. Move it or pick another name."
  }
  $branch = "feature/$Name"
  $has = { param($ref) git -C $Root show-ref --verify --quiet $ref; -not $LASTEXITCODE }
  git -C $Root fetch --quiet origin 2>$null
  if (-not $LASTEXITCODE) {
    # Ask GitHub: the local copy of a deleted branch can remain.
    $onOrigin = [bool](git -C $Root ls-remote --heads origin "refs/heads/$branch")
    if ($LASTEXITCODE) { Stop-WithError 'could not read the branches on GitHub. Try again.' }
  } else {
    Write-Host 'Could not reach GitHub. Using the last known state.'
    $onOrigin = & $has "refs/remotes/origin/$branch"
  }
  $from = if (& $has "refs/heads/$branch") { @($path, $branch) }
  elseif ($onOrigin) { @('--track', '-b', $branch, $path, "origin/$branch") }
  # No tracking: a plain push must never reach main.
  else { @('--no-track', '-b', $branch, $path, 'origin/main') }

  Write-Host "Making worktree .worktrees/$Name on $branch. This can take a minute."
  $said = git -C $Root worktree add --quiet @from 2>&1
  if ($LASTEXITCODE) { Stop-WithError "git could not make the worktree.`n$($said -join "`n")" }
}

# Waits for the first screen. Returns the error text of a failed start.
function Wait-Agent([string]$Name) {
  $screen = ''
  $drawn = $null
  $limit = (Get-Date).AddSeconds(20)
  while ((Get-Date) -lt $limit) {
    # The session ends with the agent.
    if (-not (Get-Sessions).ContainsKey($Name)) { return $screen ? $screen : '(it showed no text)' }
    $now = (@(tmux capture-pane -p -t "=stim-$Name" 2>$null) -join "`n").Trim()
    if ($now) { $screen = $now; $drawn ??= Get-Date }
    # A failed agent shows its error, then closes at once.
    if ($drawn -and ((Get-Date) - $drawn).TotalSeconds -ge 3) { return }
    Start-Sleep -Milliseconds 250
  }
}

# The mark sits in the worktree's git folder, so git never sees it.
function Get-MarkPath([string]$Path) {
  git -C $Path rev-parse --path-format=absolute --git-path stim-agent
}

function Get-ChangeCount([string]$Path) {
  # The agent may be using git, so take no lock.
  @(git --no-optional-locks -C $Path status --porcelain).Count
}

# --- Commands ----------------------------------------------------------------

function Start-Workspace([string]$Name, [string]$Agent) {
  if ($Agent -notin $Agents) { Stop-WithError "name an agent: claude or codex.`n$Usage" }
  $Agent = $Agent.ToLowerInvariant()
  if (-not (Get-Command $Agent -ErrorAction Ignore)) { Stop-WithError "$Agent is not installed." }

  $running = (Get-Sessions)[$Name]
  if ($running) {
    Stop-WithError "$running is already running in $Name. Use 'stim attach $Name', or 'stim stop $Name' first."
  }

  $root = Get-Root
  $tree = (Get-Worktrees $root)[$Name]
  if (-not $tree) {
    New-Worktree $root $Name
    $tree = (Get-Worktrees $root)[$Name]
  } elseif ($tree.Partial) {
    Stop-WithError (".worktrees/$Name is not complete: git is still making it, or was cut off.`n" +
      "If no other start is busy, remove it and start again:`n" +
      "git -C '$root' worktree remove --force --force '$($tree.Path)'")
  }

  $folder = $tree.Path
  $sub = Join-Path $folder $Name
  if (Test-Path -LiteralPath $sub -PathType Container) { $folder = $sub }

  $session = "stim-$Name"
  # No profile: a profile error must not stop the agent.
  $said = tmux new-session -d -s $session -c $folder -- pwsh -NoLogo -NoProfile -Command $Agent 2>&1
  if ($LASTEXITCODE) { Stop-WithError "tmux could not start $session.`n$($said -join "`n")" }
  tmux set-option -t "=$session" '@agent' $Agent
  Set-Content -LiteralPath (Get-MarkPath $tree.Path) $Agent

  $problem = Wait-Agent $Name
  if ($problem) {
    Stop-WithError "$Agent closed right after it started, in $folder. Its last screen:`n$problem"
  }
  Write-Host "$Agent is running in $Name."
  Write-Host "  folder  $($folder.Replace('\', '/'))"
  Write-Host "  branch  $($tree.Branch)"
  Write-Host "Open it with: stim attach $Name"
}

function Connect-Workspace([string]$Name) {
  if (-not (Get-Sessions).ContainsKey($Name)) {
    Stop-WithError "nothing is running in $Name. Use 'stim start $Name <claude|codex>'."
  }
  # A session cannot open inside another one, so switch to it.
  $verb = $env:TMUX ? 'switch-client' : 'attach-session'
  tmux $verb -t "=stim-$Name"
  exit $LASTEXITCODE
}

function Show-Workspaces {
  $sessions = Get-Sessions
  $trees = Get-Worktrees (Get-Root)
  $rows = foreach ($name in @($trees.Keys) + @($sessions.Keys) | Sort-Object -Unique) {
    $tree = $trees[$name]
    $mark = if ($tree) { Get-MarkPath $tree.Path }
    $last = if ($mark -and (Test-Path -LiteralPath $mark)) { Get-Content -LiteralPath $mark -TotalCount 1 }
    # Worktrees that stim never used stay out of the list.
    if (-not $sessions[$name] -and -not $last) { continue }
    [pscustomobject]@{
      Workspace   = $name
      Agent       = $sessions[$name] ?? $last
      Running     = $sessions[$name] ? 'yes' : 'no'
      Uncommitted = $tree ? (Get-ChangeCount $tree.Path) : '-'
      Branch      = $tree ? $tree.Branch : '(no worktree)'
    }
  }
  if ($rows) { $rows | Format-Table -AutoSize } else { Write-Host 'No workspaces yet.' }
}

function Stop-Workspace([string]$Name) {
  $agent = (Get-Sessions)[$Name]
  if (-not $agent) { Stop-WithError "nothing is running in $Name." }
  tmux kill-session -t "=stim-$Name"
  foreach ($try in 1..20) {
    if (-not (Get-Sessions).ContainsKey($Name)) { break }
    Start-Sleep -Milliseconds 250
  }
  if ((Get-Sessions).ContainsKey($Name)) { Stop-WithError "the session for $Name did not end." }

  Write-Host "Stopped $agent in $Name."
  $tree = (Get-Worktrees (Get-Root))[$Name]
  if ($tree) {
    Write-Host "Kept .worktrees/$Name on $($tree.Branch), with $(Get-ChangeCount $tree.Path) uncommitted change(s)."
  }
}

# --- Main --------------------------------------------------------------------

if ($Extra) { Stop-WithError "too many words: $($Extra -join ' ')`n$Usage" }
if ($Command -in '', 'help') { Write-Host $Usage; exit 0 }
if (-not (Get-Command tmux -ErrorAction Ignore)) { Stop-WithError 'tmux is not installed.' }

switch ($Command) {
  'start' { Start-Workspace (Get-Name $Workspace) $Agent }
  'attach' { Connect-Workspace (Get-Name $Workspace) }
  'list' { Show-Workspaces }
  'stop' { Stop-Workspace (Get-Name $Workspace) }
  default { Stop-WithError "unknown command: $Command`n$Usage" }
}
exit 0
