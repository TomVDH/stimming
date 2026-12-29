---
# stimming-cvg7
title: 'Gas giant dive: soften the shaft fan, animate the wedge and deepen the void'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-21T03:39:52Z
updated_at: 2026-12-21T03:56:08Z
parent: stimming-iyp7
---

Tom wants blended green-filtered rays, more beams, readable motion on the big funnel, more height and better performance.
- [x] Profile the upper void
- [x] Adjust light and depth
- [x] Improve wedge motion and render cost
- [x] Check both renderers and timings

- [x] Bake the 12 distant cards offline and check startup cost

## Summary of Changes

The upper void is 60 km tall. Seven overlapping green-filtered shafts share the rear-right opening. Only the 42 and 58 km columns march live by default. The 140 km wedge turns faster, with motion between baked frames. Precomputed all 36 frames into funnels.bin (1.39 MiB), with a staged GPU fallback. The cloud march skips the cabin wall, crosses clear gas faster and caps high-DPI ray counts. First and rolling cube builds use one smaller strip per frame.

WebGPU, 1968 × 1368 cabin at −18 km, ms/draw with GPU wait, before → after: dive 36.8 → 20.4, first 48 rebuild draws 79.4 → 25.7, rolling 33.5 → 18.9, cached without roll 21.4 → 11.4. WebGL2 after: 13.8, 16.9, 14.8, 8.6. Both loaded the precomputed book. Checked descent depths to −92 km, the unobstructed view, tilt and mobile aspect ratios. Build, toy tsc, syntax, four depth tests, SVG and diff checks passed.
