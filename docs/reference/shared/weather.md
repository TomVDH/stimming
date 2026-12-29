# `weather.js`, `daytime.js`, `detail.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Drivers and support, not shaders.
- `weather(k, { fog, t })`: fog is a second input (Tom, 2026-12-06); it gives `fogD`, `fogH` for `skHaze()`, `vis` and `sunK`, and stills wind and chop.
- Fog 0 keeps the storm's values.
- `weather(k, { t })` adds gusts: `gust` is a factor round 1 on `wind`, and 1 without `t` (Tom, 2026-12-19).
- `daytime.js` supplies time-based lighting and palette; `detail.js` joins quality and slow-frame watch.
- Fronts: `weather-fx.ts`, `daytime-fx.ts`.
