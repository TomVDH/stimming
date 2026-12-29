---
# stimming-z0oy
title: 'Sonder: room shader loop bounds as uniforms, so D3D11 cannot unroll them'
status: in-progress
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-15T19:16:26Z
updated_at: 2026-12-17T09:04:26Z
parent: stimming-msj1
---


Tom, 2026-12-15: the Deep Field fix (stimming-jld0), the only room-shader change for now. The five run-time-count loops in ROOM_FS (rows, set items, boxes, spheres) take their bounds from uniforms; breaks stay. Not measured on Windows (Tom has no Windows machine at hand): the Mac pane compiles in 130 to 950 ms. Cache key rooms-near-31.

- [x] Loop bounds in ROOM_FS are uniforms (rmPlace rows and set items, the box loops, the sphere loop); cache key rooms-near-31. Mac pane: same frame time and compile as before.
- [ ] Tom checks on Windows: `?bench` compile and load numbers, and the frame time. A dynamic loop with texture reads can run slower than an unrolled one on D3D11; if the stutter is worse, revert this commit only.

Windows check, 2026-12-17: cold compile is still about 18 s for one room program with the uniform loop bounds, and it compiled twice (stimming-r8fn). The effect of the loop bounds alone is not measured.
