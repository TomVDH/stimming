# `stormbase-tsl.ts`, `stormbase.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Storm base, an optional part of Cloud deck.
- `makeStormBase(TSL, { centre, radius })` goes into `makeCloudDeckTSL` as `stormBase`.
- A raw WebGL2 march uses `STORM_BASE` with its own `sbNoise(p)` and `stormBaseUniform(values)`.
- `wallDrop()` and `wallProfile()` place a funnel under the turning wall.
- Front: `STORMBASE_FX` in `clouds-fx.ts`.
- Reference: Tornado alley.
- Card: Clouds, model Storm base.
