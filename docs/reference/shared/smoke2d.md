# `smoke2d.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Billowing smoke on `fluid2d.ts`, in one vertical plane: up to 8 mouths, each with its own rate, heat, fineness, churn, soot and puff rate; heat lifts it, curl-noise eddies stir it, the wind leans it.
- `createSmoke2D(gl, { width, height, origin, domain })` returns `sources`, `wind`, `step`, `warm`, `clear`, `dispose`.
- The draw pastes `SMOKE` and `smConsts()` from `smoke.js`, then `SMOKE2D_GLSL`, and calls `smoke2d(P, S)`; `setSmoke2D()` binds it.
- Bench: `shaderbench/spikes/smoke2d.html`.
- From Cooling towers' steam.
