# `skybake.js`, `cloudnoise.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Window seat's bakes in JS, moved from `window/` (Tom, 2026-12-06), word for word.
- `skybake.js`: single scatter from cruise height into two float tables, `bake`, `lookup`, `horizonEl`, `NU`, `NV`; Ascent's looks use it.
- `cloudnoise.js`: `bakeNoise(n)`, one tiling 3D cloud texture; Calaeno and Railgun's cell lab use it.
- A page can run either bake in a worker by its URL.
- Window seat is the reference; no `shaderbench/` card.
