# `tarp.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- A site tarp on a scaffold in GLSL: `TARP_WIND` (the wall wind, a bay's belly; vertex-safe) and `TARP` (lamp light through the sheet, tube bars, grime, seams, scrim, the outside light).
- It declares no uniforms.
- Each toy keeps its sim, lamps and geometry.
- Tarp wrap is the reference; no `shaderbench/` card.
