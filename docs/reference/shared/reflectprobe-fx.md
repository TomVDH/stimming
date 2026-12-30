# `reflectprobe-fx.ts`, `reflectprobe-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Reflection probe (stimming-779c; Tom, 2026-12-28: "Yes" to a capture of the lane for the car): chosen materials mirror the real scene round one place, on WebGPURenderer and its WebGL2 backend.
- `makeReflectionProbe(TSL, GPU, renderer)` gives `see()` (what it draws), `sky()` (what lies behind), `dress(materials, base)`, `ready(scene)`, `ask(place, box)` and `step(scene)`, once a frame.
- A capture takes seven frames: six faces, then three.js's own filter by roughness.
- `share(() => light.unshaded)`, before `ready()`, on a page with Screen light's GTAO: the faces then use the shaders that the picture has. Without it, each material they show compiles twice.
- The box puts near walls at their true place.
- Matte parts keep the base light. A fixed roughness of 0.85 or more leaves the probe's code out.
- It shows what stands still; no rays.
- Front: `REFLECTPROBE_FX`.
- Card: Reflection probe.
- First user: the green sedan in East Van's View.
