@ADJUDANT.md
@AGENTS.md

# Claude-specific overrides

This file holds rules for Claude Code only. Project rules go in `AGENTS.md` and the files it names.

## Skills: three.js

Before three.js or WebGPU work, invoke the matching `threejs-*` skill or `webgpu-threejs-tsl` when your session lists it, and brief subagents to do the same.
A cloud session may lack them: then use `docs/standards/code.md` and the three.js source.
The pinned versions and the shared modules win over a skill's advice.

## Delegation

Claude leads; Gemini takes plain work. Before a large plain task (many reads, bulk edits, sweeps), follow `docs/standards/delegation.md`. Claude checks the diff and commits.
