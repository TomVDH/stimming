# `wetglass-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The Wet pane's Simulated model on WebGPURenderer (stimming-kck6): `makeWetGlassTSL(TSL, GPU, renderer, createWetGlassSim(...))`.
- It draws only; the drops, queues and fog stay in `wetglass-sim.ts`.
- It hands the sim a recording context as `gl`, so the sim's own `render()` gives the draw order, blends, amounts, drop bitmap and fog bytes; `wetglass-sim.ts` is unchanged.
- `node(linear)` is the composite over the frame (linear in and out), `size(w, h, cssW, cssH, pr, drive)`, `advance(dt, drive)`, `draw(dt)`.
- No speed map.
- A change in the sim's shaders needs the same change here.
- `@ts-nocheck` for TSL; the build writes `wetglass-tsl.js`.
- Lab: `sonder/gpu/lab-pane.html`.
