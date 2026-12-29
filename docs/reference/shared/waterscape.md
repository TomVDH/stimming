# `waterscape.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- `SEA_VERSION` numbers each significant sea change; the log is `docs/sea-versions.md`.
- A bundle: `createWaterscape(renderer, { look, legs })` composes the FFT, the surface, the recipe, the sky and four optional layers: the foam fluid (domain, grid, solver; it runs with or without legs), Rig legs (up to four posts in the fluid), the foam field and Spindrift (`seasplash.ts`; legs in the fluid throw impact spray with it on or off).
- With the fluid and the field on, the fluid owns its square and the field the sea beyond.
- Its surface draws the fluid foam as lace (`createSeaSurface` option `lace`).
- The host keeps the look, the rogue wave and any rig geometry.
- Option `pinch` turns the short waves' push so crests pinch and foam on top; only the Shader bench card passes it (v34, stimming-d5o6).
- Options: `sky` (the host's sky uniforms and shader function), `rogue` (the host's rogue height; the host writes `common.uRogue`), `fine`, `tintSpray` (false: the host tints the spray through `sprayUniforms`).
- `set()` also takes `calm`, `swellRatio` and `chopRatio`; `common` is the shared uTime, uRed and uRogue.
- Option `host` passes a `SeaHost` to every surface.
- Shader bench's Water card and Flare stack (`stimming-orvy`) run it; Albedo moves onto it (`stimming-ahjq`).
- Front: `SEA_FX` in `water-fx.ts`, beside `WATER_FX` for `water.js`; that file imports nothing.
