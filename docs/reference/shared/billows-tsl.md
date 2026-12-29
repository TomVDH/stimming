# `billows-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Billows: round smoke lobes that ride a gas, with their light, for WebGPU (three.js 0.186.1; stimming-ewsk).
- The main version.
- `createBillows({ THREE, TSL, renderer, gas, grid, size, center, per, coarse, soft, floor, noise, body })` takes `fluid3d-tsl.ts` or any gas with `vel` and `dye`; `set` takes `BILLOWS_FX` and the light of `SMOKE_FX`; `await compile()`; `step(dt)` after each gas step; `light()` when only a light moved.
- `mesh` draws it, `march(eye, dir, tEnd)` is the node for a pass of your own, `shade(p)` is its shadow on the ground, and `u` holds sun, sky, bounce, fire, tint and extinction.
- Compute works out the shade for the whole box.
- Card: Billows.
