# `probegi.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Probe GI: bounced light in a still scene, on raw WebGL2 and `gl.js` (stimming-w1lx; Tom, 2026-12-23: "Build the bounce light").
- Irradiance probes with a depth test (DDGI, Majercik and others 2019), in a grid.
- `makeProbeGI(gl, { lo, hi, count, rays, far, scene, light, lamps, values })` takes the host's GLSL: `giMap(p)` (distance field), `giAlbedo(p, n)`, `giLight(p, n, foot)` (direct light; blur small patches by `foot`, or raise `rays`).
- Pass `programs` to `linked()`; paste `glsl` in the receiving shader and call `giAt(p, n)`; `bind(prog, unit)` takes two units.
- `light(host, { level, color })` lights the probes again: call it on a light change only.
- Up to 12 still lamps bake their shadows once.
- The rays run once; a camera move costs nothing.
- A scene that moves needs another effect: Screen-space GI and reflections on WebGPU.
- Front: `PROBEGI_FX` in `probegi-fx.ts`.
- Reference: Rose window.
