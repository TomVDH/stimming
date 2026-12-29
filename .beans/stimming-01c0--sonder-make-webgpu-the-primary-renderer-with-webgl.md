---
# stimming-01c0
title: 'Sonder: make WebGPU the primary renderer with WebGL fallback'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-21T18:55:05Z
updated_at: 2026-12-21T19:10:24Z
parent: stimming-46nv
---

Tom: Lets make Sonder full WebGPU primarily. Verify live renderer and furnished rooms.

## Summary of Changes

- [x] Main route starts WebGPURenderer on three 0.186.1. Verified native WebGPU and forced WebGL2 through fully furnished rooms. Old next URL forwards. Special GLSL previews keep webgl.html.
- [x] Port balcony bands, face and city culling, room LOD and texture pacing. The scene alone uses 4x MSAA. Shared slab geometry feeds the TSL lighting shader. Picture > Night shadows restores the same lift as WebGL.
- [x] Connect sound, Lives, article, window gestures, focus, Film, edges, Dev adjustments and bench. Tested shutter, article and Lives, plus three stage sizes. 109 tests pass, 8 TODO.
- [x] Matched WebGPU views at 1453x1026: 9.54M to 0.98M triangles tight, 10.22M to 1.60M at 250 mm, 11.75M to 2.95M wide. Eight synchronized frames per view: 81.5 to 72.1, 115.8 to 106.2, 106 to 96.4 ms. Not a 60 fps result.

NEXT: outstanding parity stays under stimming-46nv (special GLSL previews and remaining Dev rows).

Full WebGPU bench on high at 1574x952: both passes agreed for all five views. Median tight 73.3/71.8 ms and wide 104.8/105.5 ms. Removed the Sonder-only tech.now WebGL trial marker.
