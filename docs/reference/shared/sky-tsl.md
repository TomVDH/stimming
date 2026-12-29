# `sky-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Sky for WebGPURenderer (stimming-kck6): `makeSkyTSL(TSL)` gives `sky.js`'s `SKY` as TSL functions, without the `sk` prefix (`dusk`, `starField`, `night`, `sky`, `N`, `fbm`, `clouds`, `hazeMean`, `haze`, `hazeMist`).
- `skyAt()` stays in `sky.js`.
- Reversed `smoothstep` edges are written as `1 - smoothstep`.
- Sonder's WebGPU port (`sonder/gpu/sky.js`) is the first user; its lab is `sonder/gpu/lab-env.html`.
- The build writes `sky-tsl.js`.
