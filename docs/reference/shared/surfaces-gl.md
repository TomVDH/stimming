# `surfaces-gl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The WebGL2 half of `surfaces.ts`, the same maths: `makeSurfacesGL(THREE, renderer)` bakes the relief tiles once.
- Its `glsl` gives `sfConcrete`, `sfPavers`, `sfMetal` and `sfSteel`, each a `Surf` with colour, roughness, normal, AO and clear coat.
- `marine`, pasted after `glsl`, gives a ship's: `sfHull`, `sfTide`, `sfAlloy`, `sfGrip`, `sfRubber` and `sfDamp` (WebGL2 only; `surfaces.ts` has no half of them yet).
- Albedo's terrace is its first host.
