# `sources-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- What a blast puts into a WebGPU gas, one part each: `fireBall`, `groundDust`, `ventJet`, `waterColumn`.
- `push()` goes in the gas's `emit` hook and `feed()` in its `dye` hook.
