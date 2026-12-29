# `explosion.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Billowing eruptions and blasts on `fluid3d.ts` and `billows.ts`, for WebGL2 (three.js 0.170; stimming-fdso).
- Hot smoke swells, and `smoke.js` lights it.
- `createExplosion(THREE, renderer, { cells, tiles, cell, boxMin, floor, noise, ceiling, drain })`: `fire(kind, { at, power, version })` runs a whole shot; the kinds are `EXPLOSION_KINDS` (`eruption`; `giant`, a column of Krakatoa's kind, whose vent is `giantVent()`; nuclear `desert`, `ocean`, `underwater`; `fertilizer`, `bomb`, `oil`, `gas`, `fuelair`, `quarry`, `fireworks`, `grain`, `rocket`, `meteor`, `asteroid`, `moon`, `implosion`, `paint`, `frozen`) and `blastAt()` is their timeline.
- The kinds in `EXPLOSION_V1` have a version 1, before their match with the test papers: give `kindValues(kind, 1)` to `set` and `version: 1` to `fire`.
- `jet()` and `glow()` let a toy drive its own vent and light.
- `set` takes `EXPLOSION_FX`, `smoke` takes `SMOKE_FX`; `step`, `tick`, `clear`, `light`, `wind`, `dispose`.
- The host's shader pastes `head`, `EX_NO_HOST` (or its own `exLight()` and `exMask()`) and `EXPLOSION_GLSL`, spreads `uniforms`, and calls `exMarch(eye, dir, tEnd, tHit)`.
- `uExSun` and `uExSky` are its sun and sky.
- `SHOCK_GLSL` with `ex.shock` draws the shock front and its dust ring (`shockAt()`), on the ground or from a burst in the air.
- `SLOPE_GLSL` lays the dust ring on ground of any shape: the host defines `exGround(xz)` and calls `exDustOver()` (Eruption on the card).
- `SHELL_GLSL` is the clear shell alone, for a grade pass.
- `FAN_GLSL` with `ex.fan` draws dust where no air slows it (`exFan()`), for the Moon and the asteroid.
- A kind with `stop` holds time still; `ex.held` runs from 0 to 1.
- A kind with `third` is paint: three pigments and no fire.
- The dye holds smoke, heat, mist and dust: lifted damp air turns to rings of mist (`moist`), hot gas is brown (`nitro`).
- `unit` keeps the knobs' lengths when the grid gets finer; `steps` sets the march.
- The march crosses empty blocks of 8 cells in one step (`uExFull`).
- Front: `explosion-fx.ts`, with `EXPLOSION_KINDS`.
- Volcano is the reference.
- Its `shaderbench/` card is Explosion.
- `tests/explosion.test.mjs`.
