# `fluid2d.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The 2D fluid: Stam stable fluids on a flat grid, raw WebGL2 on `gl.js`.
- `createFluid2DGL(gl, { width, height, domain, boundary, jacobi, vorticity, damping })` returns `vel`, `step(dt, { onForce, onAfterProject })`, `pair()` for dye, `advect`, `pass`, `clear` and `dispose`.
- A force or source pass pastes `FD_HEAD`.
- Plan: `docs/plans/fluid2d.md`. three.js and WebGPU toys are out of scope.
