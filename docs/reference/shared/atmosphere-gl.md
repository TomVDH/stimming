# `atmosphere-gl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The WebGL2 half of `atmosphere-tsl.ts`'s sky, the same maths: `makeSkyBakeGL(THREE, renderer)` bakes every bounce, haze and smoke to a small map when the light changes.
- `SKYBAKE_GLSL`: `sbAt(d)`, the sky, and `sbSun(h, mu)`, the sunlight at a height.
- Also `hazeSun`, `smokeSun`, `AIR_KM`.
- Albedo is its first host.
