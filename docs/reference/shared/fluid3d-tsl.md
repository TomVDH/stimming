# `fluid3d-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The same gas for WebGPU (three.js 0.186.1, compute; stimming-ewsk), with the same knobs and numbers.
- `createFluid3D({ THREE, TSL, renderer, cells, cell, boxMin, emit, dye, swell, stuff, drift, values })`: the hooks are TSL functions, `emit(v, { P, s, dt, time })` changes the velocity and `dye({ d, P, v, pc, dt, time })` returns the new dye.
- `await compile()`, then `set`, `step`, `tick`, `clear`, `vel`, `dye` (a node), `noise`, `dispose`.
- New gas on WebGPU starts here, not from `fire.js`, whose emitters pile up smoke that lasts.
- No toy yet; the Billows card draws it.
