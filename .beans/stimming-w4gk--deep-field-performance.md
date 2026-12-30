---
# stimming-w4gk
title: 'Deep Field: performance'
status: in-progress
type: task
priority: normal
tags:
    - toy:deepfield
created_at: 2026-12-07T10:21:02Z
updated_at: 2026-12-28T20:11:53Z
parent: stimming-f492
---

Tom (2026-12-07, after the main shelf move): "performance bad -- open bean for later".
One perf change at a time, judged live in motion with Tom.

- [ ] Measure: frame time per stop (long lens, wide, full, x32) and per object, on both backends (?gpu, ?gl)
- [ ] Find the cost: the dust march steps, the star point count, the cosmic web splats, the post pass, the edge and beyond scenes
- [ ] Check idle: the loop sleeps when nothing moves; a hidden tab stops it
- [ ] One change at a time, each judged live by Tom

Tom reports a brief severe hitch. On WebGPU, Milky Way Standard at 822 x 1078: up to eight outstanding frames, up to 2866 ms from submit to callback under load. Also a 1001 ms task during startup.
- [x] Bound queued frames and check zoom, tilt and drift
- [x] Identify and split the long startup task without changing the generated data

Frame queue: cap unfinished work at two on WebGPU and WebGL2. Keep all pixels and samples. WebGPU Standard 822 x 1078, full view to 90 degrees to close and back: peak two outstanding. Median intervals 33, 17, 17, 17 ms, worst 67 ms. A 1620 x 1220 stress run still reached 133 ms at full view. WebGL2 rendered through a zoom both ways, no GL error. Timings depend on concurrent GPU load. Startup profile: one 1310 ms task combines the arm map, star populations and other setup.

Setup: yield between objects, during the arm map and while assigning colours to the web. The full map SHA-256 stayed bd4ecf81ecef94477da960cb4e697d830459964aa03ac0215a4f009de4d76b56. Peak main-thread startup tasks after: 166 and 69 ms on WebGPU, 83 ms on WebGL2. Both backends reached an edge-on tilt, zoomed in and out, showed web particles and switched back. Build, syntax, Deep Field type check and 28 tests pass, including five separate nova tests. No shader or shared changes. NEXT: Tom judges the motion. Full views on large canvases can still draw slowly under GPU load. Leave sampling and resolution unchanged pending review.
