# `volnoise-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Volume noise for WebGPURenderer (stimming-7t7a): `volAtNode(TSL)` is `volnoise.ts`'s `volAt` word for word as a TSL `Fn`.
- `makeVolNoise(TSL, THREE, renderer, n = 64)` bakes it once (`bake()`) into a 2D atlas of z slices, each with a one-texel border of wrapped noise, so it draws on WebGPU and the WebGL2 fallback alike; `read(p)` filters in all three axes and tiles every 1. 64 cubed is a 528 x 528 half-float atlas, about 2.2 MB.
- `@ts-nocheck` for TSL; the build writes `volnoise-tsl.js`.
- Star Chart's TSL dust puffs are the first user.
