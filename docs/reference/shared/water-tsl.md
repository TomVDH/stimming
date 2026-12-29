# `water-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Water for WebGPURenderer (stimming-kck6): `makeWaterTSL(TSL)` gives `water.js`'s `WATER` as TSL functions, without the `wt` prefix (`foot`, `swell`, `chop`, `sets`, `waves`, `rings`, `normal`, `fresnel`, `glint`).
- GLSL `inout` and `out` sig2 comes back as `{ slope, sig2 }`.
- Octave and layer counts are JS numbers.
- Sonder's inlet (`sonder/gpu/shore.js`) is the first user.
- The build writes `water-tsl.js`.
