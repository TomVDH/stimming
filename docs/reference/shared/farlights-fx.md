# `farlights-fx.ts`, `farlights-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Far lights (Tom, 2026-12-27: "light flicker too like it happens IRL"; stimming-snn8): street lamps, houses and beacons kilometres away as points of light, on WebGPURenderer and its WebGL2 backend.
- `makeFarLights(THREE, TSL, { spots, colours, powers, depth, through })` gives a scene that adds to the finished light; a lamp keeps its true light at any size on the screen.
- `makeTwinkle(TSL)` is the part alone: `at(seed, metres)` gives a brightness round 1 that swells and shimmers with distance.
- Its seven waves run in one loop with a uniform end, for Windows' compiler.
- `set()` takes the knobs of `FARLIGHTS_FX`, plus `time` and `level`.
- The East Van View is the first user.
