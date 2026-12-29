---
# stimming-wzhc
title: 'Shader bench: the Sea system (plan step 10)'
status: completed
type: task
priority: normal
created_at: 2026-12-26T11:34:12Z
updated_at: 2026-12-26T11:41:00Z
parent: stimming-sluc
---

Tom, 2026-12-26: "Do step 10, then stop: Next systems ... Sea". The fifth system.

- [x] Survey how toys wire a sea
- [x] shared/system-seastate.ts (the id `sea` is the module’s), its signals and adapters
- [x] Fronts' takes, wiring.js, tools/build.mjs
- [x] Tests
- [x] Docs and references

## Summary of Changes

- `shared/system-seastate.ts`: `makeSea({ weather, from, state, pace, grain })`. It gives `seaState` and `seaTime`. The `sea` adapter sets the bundle’s weather only when it moves by `grain`.
- `signals.ts`: `seaState`, `seaTime`, `lakeSwell`, `lakeChop`, `lakeSets`. `system.ts` reads the three lake values from the weather driver; `WEATHER_FX` gives them.
- `water-fx.ts`: the lake has a role and its takes; the sea takes `seaState`; the Water card shows both fronts.
- `wiring.js`, `tools/build.mjs`, `tests/system-seastate.test.mjs` (11 tests), the standard, the guide, the Files table, both references.

## Survey (read-only)

On the bundle: Albedo (sheltered, 0.6 × storm), Flare stack (open sea, clock × 0.6), Wind farm (state from a wind knob, clock × 0.65, set only on a change of 0.012). On the lake: Foghorn, Sonder, Train Ride take swell, chop, sets and rings from the storm.

## Not in the system yet

- Wave height and period in metres and seconds: `seaState()` in ocean-recipe.ts holds them, and a system imports no effect.
- A height sampler for boats and cameras: the lake and the bundle have two unlike functions.
- The sea’s look (key, sky and fog colours), the fog’s `calm` and ratios of Flare stack, sound levels.
- The wind’s direction: the shared seas cannot turn.
- No toy uses the system yet, and it has no card.
