# `conditions.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The scene's weather state (stimming-vqjw): `makeConditions({ storm, fog, time, direction, air, mean })`.
- `set()` from the sliders, `to(seconds)` each frame, then every part reads `air`, `wind()`, `steady()`, `travel`, `wet` and `storm`.
- `wet` is the water on the ground: it rises fast in rain and dries slowly; `soak(rain)` is its goal.
- A toy with weather starts here, not from `weather()` alone.
- Albedo is the reference (`bayConditions()`).
- Guide: `docs/guides/weather.md`.
