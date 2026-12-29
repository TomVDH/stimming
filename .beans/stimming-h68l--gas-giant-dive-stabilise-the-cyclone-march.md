---
# stimming-h68l
title: 'Gas giant dive: stabilise the cyclone march'
status: scrapped
type: bug
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-22T19:59:28Z
updated_at: 2026-12-22T20:08:39Z
parent: stimming-xznd
---

Tom: lots of hatching and jittering on the cyclone march.

- [x] Isolate the patterned sampling in motion
- [x] Stabilise the cyclone while keeping the cloud edge and the glide
- [x] Compare motion on WebGL2 and WebGPU and update PR #216

## Summary of Changes

The first fixed-depth trial wobbled. Replaced it with decorrelated sampling and range-based reprojection in storm coordinates. Carried the ceiling detail with the folds and refined the first hit. At −282, −320 and −365 km the frame-to-frame second difference fell by 43 to 55 percent in a controlled 0.1 km step comparison. WebGL2 and WebGPU rendered the moving pass. Build, scoped types and shader compilation passed.

NEXT: Review the glide in PR #216.

## Reasons for Scrapping

Tom found the motion worse than before. Restore the original sampling, storm coordinates and history on both renderers. The numerical difference alone did not establish stability in motion.
