---
# stimming-jvet
title: 'Sonder: spike instanced 3D interiors against interior mapping'
status: completed
type: spike
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-22T07:50:25Z
updated_at: 2026-12-22T08:18:19Z
---

Does rasterizing the existing room plans improve native WebGPU cost? Tom asked for the one-tower spike.

- [x] Build a separate, switchable one-tower preview.
- [x] Compare identical native close, medium and wide shots, memory and startup.
- [x] Check the picture and report the tradeoffs.

Tom also wants a much taller tower. Use roughly twice the residential floors for both sides of the comparison.

Tom asks about baking the shader and randomising each visit. Add a fourth comparison: a new front-on texture bake per load with a repeatable seed. Measure bake time, memory, native motion cost and the lost parallax.

## Findings

`sonder/gpu/spike-interiors.html` picks a new seed per load. Verified 427991 then 141867. `?gpu&seed=7&bench` replays the comparison. One Bay tower, 65 typical floors plus five at the top, 923 furnished rooms. Lite takes input while the shader bakes. A/B/C switches 3D/Shader/Baked; Measure also runs Lite. Other modes load on demand.

WebGPU, 2082×1850 native. Two passes in opposite order, 3 warmups then median of 15 draws per mode, each through queue completion. Second run after startup:

| mm | 3D ms | Shader ms | Baked ms | Lite ms |
| --- | --- | --- | --- | --- |
| 1200 | 7.6 / 6.8 | 135.9 / 135.6 | 6.6 / 6.7 | 8.6 / 8.6 |
| 250 | 8.2 / 9.1 | 144.2 / 148.5 | 8.6 / 8.5 | 10.6 / 10.5 |
| 71 | 9.2 / 27.1 | 84.8 / 90.6 | 10.6 / 8.5 | 10.1 / 10.1 |

The first run fluctuated heavily across all modes (baked close 20.6 / 37 ms, shader 359.6 / 312.4 ms). The wide mesh result also varied. These are still-view frame costs on a busy machine, not guaranteed FPS.

Lite with shared tower, art and post: 2208 ms, 366.7 MiB. Additional setup through first frame and Three's tracked GPU allocations in order: bake 1658 ms / 55.3 MiB, mesh 1031 ms / 68.9 MiB, live shader 3049 ms / 1.5 MiB. Resources and pipeline caches overlap. Renderer init and network excluded. This is a single tower with open blinds and fixed time, no city, weather, reflected skyline or live TV.

Mesh has depth, real layout boxes, turned props and fixtures; static vertex light, plain glass, simplified finishes, doors, corners and inhabitants limit fidelity. The 18 px/m bake keeps the shader's room colours but freezes window light and glass and loses depth. At 1200 mm the 54 texels per floor look soft. Prefer baked at distance and modeled rooms near the eye. No production change.

QA: in-app WebGPU, seed replay, controls, switching while loading, desktop and phone layout checks. 102 tests passed, 8 existing TODOs. JS syntax passed. No spike type diagnostics. The shared tower emits its existing toNonIndexed warning.

NEXT: Tom to judge whether the close-up needs the shader's material detail on actual meshes.
