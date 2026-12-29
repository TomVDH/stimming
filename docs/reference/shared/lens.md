# `lens.ts`, `stock.ts`, `filmcam-gl.ts`, `filmcam-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Film's lens and medium stage (stimming-mdz9).
- Film loads them; a toy never does.
- `lens.ts`: six lenses traced from their patents by `tools/lenstrace.mjs`, each with up to 16 ghosts (a named light draws them all; the highlights draw the first six, the strongest; the last ones are light that reflects four times, made brighter than in life), the coating's colours, the rays, `lensPlace()` (where a light shows through the bent picture), `packFlares()` (every named light in one list for both backends), and `lensGlow()` (the share of each blur level for diffusion, dirt and halation).
- `stock.ts`: eleven film stocks from their data sheets, six formats, five sensors with measured noise; `STOCKS`, `GAUGES` and `SENSORS` stand in the order of `film.ts`'s names.
- `filmcam-gl.ts` and `filmcam-tsl.ts` draw one picture on the two backends.
- A WebGPU stage takes 12 uniform buffers, so `filmcam-tsl.ts` keeps every list in one.
- The glow is a pyramid: eight halvings with a 1 3 3 1 filter, each read through a cubic B-spline, so a lamp blurs round.
- The WebGL2 pass names its mip level in the shader: some drivers ignore `TEXTURE_BASE_LEVEL`.
- `tests/filmcam.test.mjs`.
- Sources: `CREDITS.md`.
