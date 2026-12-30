---
# stimming-itix
title: 'Gas giant dive: layer wind wisps and settle distant cloud noise'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-21T04:17:45Z
updated_at: 2026-12-21T04:25:16Z
parent: stimming-iyp7
---

Tom wants fine intersecting horizontal and diagonal clouds, a clearer long sightline and less raymarch grain near the horizon.
- [x] Check the moving and baked horizon
- [x] Add wind layers and improve reach and sampling
- [x] Verify appearance and performance on both renderers

## Summary of Changes

Added layered horizontal and diagonal wind wisps. Kept the crossing strand over distant cards after the cube settles. Thinned the green haze and faded fine rain streaks and small ceiling gaps into their broad field at distance. The dark flecks beside the far rope were visible before the rain change and cleared after it.

Checked the moving and baked view in WebGPU and WebGL2 at −20 km, the angled view and cabin, and stepped through the upper void on GL. At 1968 × 1368 without the frame, WebGPU measured 20.5 ms moving and 9.0 ms cached without roll. WebGL2 measured 14.7 and 8.9 ms. WGSL generation, build, toy type check and four depth tests passed.
