# `system.ts`, `system-smokefire.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- `system.ts`: the core of every system; `makeSystem()` reads the drivers and gives each joined module its signals, `systemRows()` gives the Dev rows.
- `system-smokefire.ts` (stimming-y5pp): Smoke, gas and fire; `makeSmokeFire({ day, weather, from, light, windGain })` gives the wind to Fire and Jet exhaust, and the place's light to Billows and Explosion.
