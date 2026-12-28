---
# stimming-w4gk
title: 'Deep Field: performance'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T10:21:02Z
updated_at: 2026-12-28T20:08:31Z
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
- [ ] Identify and split the long startup task without changing the generated data

Frame queue: cap unfinished work at two on WebGPU and WebGL2. Keep all pixels and samples. WebGPU Standard 822 x 1078, full view to 90 degrees to close and back: peak two outstanding. Median intervals 33, 17, 17, 17 ms, worst 67 ms. A 1620 x 1220 stress run still reached 133 ms at full view. WebGL2 rendered through a zoom both ways, no GL error. Timings depend on concurrent GPU load. Startup profile: one 1310 ms task combines the arm map, star populations and other setup.
