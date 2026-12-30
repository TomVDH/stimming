---
# stimming-tbxt
title: 'Gas giant dive: spiral the ammonia clouds into a volumetric funnel'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-20T19:26:45Z
updated_at: 2026-12-20T19:35:18Z
---

Tom wants the opening cyclone to funnel inward through the top cloud deck. Reference: Star Chart cloud march and bake.

- [x] Trace the polar volume and motion in Star Chart
- [x] Shape and advect the opening funnel
- [x] Check orbit, approach, performance and build

## Summary of Changes

The orbital cyclone now draws the ammonia deck down a funnel. A 384 × 160 × 24 polar volume bakes once using the existing noise. The map and cloud march sample that bake along the inward spiral, after Star Chart’s disc clouds. The orbital history favours fresh detail.

Checked orbit, 8 and 16 seconds of storm motion, approach and all four march zones in the in-app browser. Checked 1280 × 800, 375 × 812 and 812 × 375, hold, release, drag and pinch. No GL or console errors. Warm frame samples at 1280 × 800: 14 ms in orbit, 11 to 25 ms diving from orbit through the ammonia deck. Build, Gas Giant TypeScript, bundle syntax and diff checks passed. Local commit only: main diverged.

NEXT: Tom judges the moving funnel at /gasgiant/?dev&alt=260.
