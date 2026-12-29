# `bokeh-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Bokeh on WebGPURenderer (Tom, 2026-12-15: yes; bean `stimming-uu96`): the TSL twin of `BOKEH` in `bokeh.js`, from Buoy Business's tilt-shift.
- `bokehGather(TSL, tex, uv, rad, { blades, hotT, hotW, rim, weightAt })` is the part: the same 48 golden-angle taps and weights as the GLSL.
- `makeBokeh(TSL, GPU, renderer, scene, camera)` is the pass: `{ pipe, set(knobs), render(), aspect(a), dispose() }`; the disc size comes from depth (Focus, Range), the gather runs at Resolution and mixes in by blur size, and Edges keeps sharp near things out of the blur behind.
- A gather cannot spread a blurred near thing over a sharp far one.
- Knobs: `BOKEH_FX` (`bokeh-fx.ts`, the front).
- Runs on WebGPU and on the WebGL2 backend.
- Its `shaderbench/` card is Bokeh.
