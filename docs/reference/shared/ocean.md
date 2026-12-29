# `ocean.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Ocean (three.js 0.170): a live JONSWAP sea state and its GPU inverse FFT, after Buoy Business's bake.
- `oceanSystem()`, `oceanDensity()`, `oceanFill()` and `oceanDraws()` hold the maths; `createOcean(THREE, renderer, { cascades, derivs })` returns `fill`, `run`, `out`, `deriv`, `foam` (R the foam memory, G this frame's new foam) and `dispose`.
- The host keeps its own sea recipe, hero rollers, rogue wave and foam, or takes them from `waterscape.ts`.
- Strict TypeScript; the build writes `ocean.js`.
- Flare stack's sea (through `waterscape.ts`) and its spike-water view both use it.
- Its `shaderbench/` card is Water, model Sea.
- `water.js` stays the analytic surface, a different module.
