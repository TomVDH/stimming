# `clouddeck.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Cloud deck for WebGLRenderer (three.js 0.170): the GLSL twin of `clouddeck-tsl.ts`, the same shapes and light.
- `makeCloudDeck(THREE, renderer, { sky })`: the host's `sky.glsl` defines `cdSky(d)` and holds `atmosphere-gl.ts`'s `SKYBAKE_GLSL`.
- `set(values)`, `light({ dir, gain, night, haze, hazeKm, smoke })`, `move(t)`, `view(camera)` before the scene, `settled()`.
- `OVER_GLSL` with `overU`: `cdOver(c, uv)` on screen, `cdMirror(c, dir)` for mirrors and fill light.
- Cloud shadow: `shadeBox(cx, cz, size)`, then `SHADE_GLSL` and `shadeU`: `cdShade(p, sun)`.
- Albedo is the reference.
- Plan: `docs/plans/clouddeck.md`.
