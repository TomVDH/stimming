# `volnoise.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Volume noise (three.js 0.170): `volTex(THREE, renderer, size)` bakes a tiled 3D Perlin-Worley texture once per renderer; R billows, G fine Worley, B Worley.
- `VOL_NOISE` is its GLSL, word for word Railgun's.
- Strict TypeScript; the build writes `volnoise.js`.
- Flare stack is the reference.
- Its `shaderbench/` card is Volume noise.
- Front: `volnoise-fx.ts`.
