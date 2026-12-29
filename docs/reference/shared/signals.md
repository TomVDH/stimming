# `signals.ts`, `system-skyweather.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- How modules connect (stimming-sluc; `docs/standards/shared-fx.md`, How modules connect).
- `signals.ts`: every value that passes between modules, with one name and one unit (`SIGNALS`, type `Signals`).
- `system-skyweather.ts`: the Sky and weather system.
- `makeSkyWeather({ day, weather, light })` takes the drivers a toy made (`dayClock()` or `dayAt()`, `makeConditions()`); `join({ clouddeck, sea, precip, glass })` takes any subset of modules; `to(seconds)` gives each its signals; `now` holds them for the toy's own shaders.
- `systemRows()` gives the Dev rows: roots first, then a group for each joined front.
- It imports no effect.
