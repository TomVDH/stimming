# Delegation

Claude hands plain work to Kimi and Gemini. This keeps Claude's spend for work only Claude does well.
Claude stays the lead: it writes the brief, checks the result and commits.

## Who does what

| Agent | Strength | Give it |
|---|---|---|
| Kimi | Cheap, steady on mechanical edits | Bulk edits to a set spec, renames, ports to a written pattern, doc sweeps, link and credit checks, size and count tables |
| Gemini | Very large context | Reads across many files: audits, inventories, "where is X used", summaries of long files, cross-toy comparisons |
| agy (Gemini 4 Neon) | Very large context, through Antigravity's CLI | The same reads as Gemini. Team B's read lane (Tom, 2026-12-07: "agy Gemini Neon") |
| Claude | Judgement and visual craft | Shaders, visuals, icons, motion, design, sound, anything Tom judges live, briefs, review, commits |

Never delegate visual or sound work, `shared/` or menu edits, vault writes, or commits.

## The steps

1. **Decide.** Delegate when the task is plain and a full answer costs Claude more than about ten file reads or twenty edits. Otherwise do it.
2. **Brief.** Write the brief in the scratchpad. Use the form below. Name every file the agent may touch.
3. **Run.** `tools/delegate.sh <kimi|gemini|agy> <read|write> <brief.md>`. Read mode changes no files. Long runs go in the background.
4. **Check.** Read the report. For write mode, read `git diff -- <files>` and run `npm run check` when TypeScript changed. A wrong result goes back once with a sharper brief, then Claude does it.
5. **Land.** Claude commits through `tools/commit.sh` with the bean id, as for its own work.

Run independent briefs in parallel: one Gemini read and one Kimi write at the same time is fine. Two writers never share a file.

## Brief form

```markdown
Goal: one sentence.
Bean: stimming-xxxx
Files you may touch: path/a.ts, path/b.md   (read mode: "none")
Read first: docs/standards/code.md, docs/toys/<id>.md
Do:
1. ...
2. ...
Done when: a check the agent can run or see.
Do not: anything near the task that must stay as it is.
```

## The wrapper

- `tools/delegate.sh` adds the fixed rules: no git, no servers or browsers, only the named files, end with `## Report`.
- Logs go to `.delegate/` (git-ignored). The wrapper prints only the report.
- Kimi: `kimi -p`. Headless Kimi runs edits and shell commands without asking, in either mode. The rules are instructions, not a sandbox.
- A guard compares git state before and after the run: HEAD, branch, index, stash, and in read mode the working tree. A change fails the run with exit 3. Claude then inspects the repo before anything else.
- Gemini: `gemini -p`; read mode is `--approval-mode plan`, write mode `auto_edit`. Gemini needs a login once: run `gemini` in a terminal.
- agy: `agy -p --model "$AGY_MODEL"` (default `gemini-4-neon-high`); read mode is `--mode plan`, write mode `accept-edits`.
- Kimi's model: `KIMI_MODEL` passes `-m`; empty keeps `default_model` in `~/.kimi-code/config.toml`.

## Lanes

A team runs its delegates as lanes, one tmux pane each (team B: session `teamb`).
Each writing lane works in its own worktree: run `tools/delegate.sh` from that worktree, and the wrapper works there.
A bean names its lane in a tag: `lane:claude`, `lane:gemini`, `lane:kimi-a`, `lane:kimi-b`.
An idle lane takes the highest-priority ready bean in its own lane.
