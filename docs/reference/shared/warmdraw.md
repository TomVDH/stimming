# `warmdraw.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Warm draw (stimming-w1n5), for WebGPURenderer.
- `compileTogether(renderer, work)` lets a `compileAsync()` compile its shaders side by side.
- Its `depth` says how deep the real draw stands: 1 for a scene that a pass draws inside a full-screen draw. three.js keeps shader code per depth, so a wrong one builds everything twice.
- `sendPictures(renderer, scene)` sends the pictures before the first compile, in Firefox and Zen. A picture that goes up during a compile stops the page there. `screenlight-tsl.ts` calls it in `ready()`.
- `warmDraw(renderer, draw, { scene })` compiles what `compileAsync()` leaves out: shadows, passes, hidden parts. It works in slices of 50 ms. In Firefox and Zen it waits only for a full group, and a part that was drawn once stays out until the last draw.
- `lateParts(renderer)` lets a part that loads later show when its shader is ready. Its `busy()` is true while Firefox or Zen compiles that shader: the page's loop then draws nothing, for 10 s at most.
- On three.js 0.187 `compileTogether()` waits for a full group before each part sends its pictures. That version does not wait by itself.
- `tests/warmdraw.test.mjs`. Dépanneur is the reference.
