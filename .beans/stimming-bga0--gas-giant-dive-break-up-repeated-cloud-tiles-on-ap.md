---
# stimming-bga0
title: 'Gas giant dive: break up repeated cloud tiles on approach'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-22T08:52:35Z
updated_at: 2026-12-22T09:01:47Z
parent: stimming-xznd
---

Tom sees tiling throughout the view after the orbital shading pass.

- [x] Trace repeated patterns from the globe through the cabin view
- [x] Break up the repetition in both views
- [x] Check motion, the handoff and both renderers

## Summary of Changes

Replaced the 4,096 km repeating swirl tile with one tapered, non-repeating 16,000 km map at the same texture size. Bent the belts, staggered the thunderheads and broke the repeating angular ridges with warped cloud cells.

Checked the approach in motion on WebGL2, and the transition, storm and cabin on WebGPU. No renderer errors. Build, Gas Giant types, GPU regeneration and 17 tests passed.

NEXT: Tom to review the flight from the full globe through boarding at ?dev&planet.
