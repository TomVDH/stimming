# `warmdraw.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Warm draw (stimming-w1n5), for WebGPURenderer.
- `compileTogether(renderer, work)` lets a `compileAsync()` compile its shaders side by side.
- `warmDraw(renderer, draw, { scene })` compiles what `compileAsync()` leaves out: shadows, passes, hidden parts. It works in slices of 50 ms. In Firefox and Zen it waits only for a full group, and a part that was drawn once stays out until the last draw.
- `lateParts(renderer)` lets a part that loads later show when its shader is ready. Its `busy()` is true while Firefox or Zen compiles that shader: the page's loop then draws nothing, for 10 s at most.
- `tests/warmdraw.test.mjs`. Dépanneur is the reference.
