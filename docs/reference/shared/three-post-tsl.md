# `three-post-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The TSL twin of `three-post.ts` for WebGPURenderer (three 0.186.1; Tom, 2026-12-19: yes; `stimming-kf4e`): `bokehPass(THREE, TSL, color, depth, camera, { max, samples })`, `bloomPass(THREE, TSL, BloomNode, input, o)` and `filmGrade(THREE, TSL, node, look)`, with the same setting names and the defaults `three-post.ts` exports.
- Sonder's WebGPU page is the first user.
- `@ts-nocheck` for TSL; the build writes `three-post-tsl.js`.
- It shares the `three-post.ts` look; no card of its own.
