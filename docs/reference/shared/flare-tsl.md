# `flare-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Flare for WebGPURenderer (stimming-wzaj): `makeFlare(TSL)` gives `flare.js`'s `FLARE` word for word as TSL functions, without the `fl` prefix (`offset`, `veil`, `streak`, `ghost`, `ghosts`, `warm`, `screen`, `flare`, `orb`, `line`, `buoy`) and its constants (`ORANGE`, `BB`, ...).
- Call them inside `Fn()`; uv and src have y up, as in GLSL.
- `@ts-nocheck` for TSL; the build writes `flare-tsl.js`.
- `lens` draws its ghosts in one loop, for the look that shows. Written out twelve times for each of two looks, they cost Windows' compiler 2 s in every page with the film camera.
- `lens` is `flLens()` without its light body, and `ring` is `flcRing()`.
- Star Chart's TSL path and Lens use it.
