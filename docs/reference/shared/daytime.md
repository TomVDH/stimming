# `daytime.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Time of day: `dayAt(hour, { moon })` gives the sun, the moon, the palette from `sky.js`, the key light, the lamps, and Buoy Business's night (`night`, `key`, `lift`; `moon: 'high'` keeps the moon at 0.3 of height at least).
- `dayClock()` eases the hour.
- `sky.js` has `skNight(dir, moon)`, the night sky.
- `tests/daytime.test.mjs` proves the values.
- Fog horn is the reference.
- Plan: `docs/plans/daytime.md`.
