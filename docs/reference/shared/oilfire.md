# `oilfire.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Fire and smoke for WebGL (three.js 0.170 or raw WebGL2), GLSL strings: `OIL_BODY` (the palette), `OIL_FIRE` (`oilFire()`, a flame volume and a 20-step march), `PLUME` (`smokePlume()`, a black plume bent by the wind under a cap).
- Every input is an argument; the shader samples `volnoise.ts` through a `sampler3D`.
- Flare stack is the reference; moved from its `src/fx/` word for word (stimming-oilf).
- `fire.js` is the WebGPU fire.
- No `shaderbench/` card yet.
