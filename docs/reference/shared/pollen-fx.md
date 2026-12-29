# `pollen-fx.ts`, `pollen-tsl.ts`, `pollen.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Pollen film (Tom's pick, 2026-12-26; stimming-867q): yellow dust that floats on water and that the flow carries; no image.
- `makePollen(TSL)` on WebGPU, `POLLEN` with `pollenUniforms(values)` on WebGL2; both draw one picture.
- `from` and `carry` step a field of three numbers (how far the film moved, and how much thicker it is), `film` gives the cover at a point, `color` its paint.
- The host owns the water, the flow, the light and the two field textures.
- Card: Pollen film.
