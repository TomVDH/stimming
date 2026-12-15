---
# stimming-z0oy
title: 'Sonder: room shader loop bounds as uniforms, so D3D11 cannot unroll them'
status: in-progress
type: task
created_at: 2026-12-15T19:16:26Z
updated_at: 2026-12-15T19:16:26Z
parent: stimming-msj1
---

Tom, 2026-12-15: the Deep Field fix (stimming-jld0), the only room-shader change for now. The five run-time-count loops in ROOM_FS (rows, set items, boxes, spheres) take their bounds from uniforms; breaks stay. Not measured on Windows (Tom has no Windows machine at hand): the Mac pane compiles in 130 to 950 ms. Cache key rooms-near-31.
