# `fluid3d.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- A 3D gas on a grid for WebGL2 (three.js 0.170), the volume twin of `fluid2d.ts`: the slices pack into one 2D float texture.
- `createFluid3D(THREE, renderer, { cells, tiles, cell, boxMin, uniforms, emit, dye, values })` owns curl, velocity, divergence, Jacobi pressure and projection; the toy's `emit` chunk defines `fl3Stuff()` and `fl3Emit()`, its `dye` chunk is the dye pass, and it draws the gas itself, pasting `head`.
- Optional: a `swell` chunk (`fl3Swell()`) for gas that expands, and `drift` for the pace of the turbulence.
- `set`, `step`, `tick`, `clear`, `vel`, `dye`, `dispose`.
- Steelworks is the reference; other copies still stand (stimming-y6mo).
- Front: `fluid3d-fx.ts`.
