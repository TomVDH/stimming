# `figures.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Flat figures (three.js 0.170): `FIG_GLSL` draws people as GLSL distance shapes, `walker()` and its builds and poses.
- `figureCards(THREE, spots)` builds upright cards; `FIG_CARD_VS` turns them to the lens (`figCard(feet)`); `FIG_INK` gives `figInk(t, light, sky, day)`, ink with a rim that fades in daylight.
- `WAIT_BUILDS`, `WAIT_POSES` suit people who wait.
- Strict TypeScript; the build writes `figures.js`.
- Frietkot is the reference; Train Ride uses it in sheds and on platforms.
