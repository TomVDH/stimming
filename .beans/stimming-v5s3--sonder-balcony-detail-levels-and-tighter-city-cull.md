---
# stimming-v5s3
title: 'Sonder: balcony detail levels and tighter city culling'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-21T18:13:38Z
updated_at: 2026-12-21T18:23:12Z
parent: stimming-msj1
---

Performance work from stimming-guov.
- [ ] Keep close balconies intact and simplify distant geometry
- [ ] Cull off-camera city and tower geometry
- [x] Compare fixed views and test

## Summary of Changes

Sonder WebGL uses three balcony index ranges, glass and band box tests, far slice checks and per-instance city culling. Mirror captures restore full geometry. No shared edits.

Medium bench, tower 1, 1552x958: tight 1.19M triangles / 90 draws, wide 2.18M / 265. Previous 1453x1026: 7.24M / 276 and 8.80M / 376. Timing noisy. Matched 1200 mm close-up readback identical; city-only comparisons identical at five angles. 99 tests pass, 8 existing TODO. Repo check blocked by existing shared errors.

NEXT: Tom checks zoom transitions and frame pacing on hardware.
