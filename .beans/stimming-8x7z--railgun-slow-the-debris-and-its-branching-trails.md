---
# stimming-8x7z
title: 'Railgun: slow the debris and its branching trails'
status: completed
type: task
priority: normal
tags:
    - toy:railgun
created_at: 2026-12-20T10:21:52Z
updated_at: 2026-12-20T10:23:39Z
parent: stimming-5djl
---

- [ ] Slow debris motion while keeping the blast at full speed.
- [x] Verify trails, secondary breaks, landings and reset.

NEXT looks requested by Tom: cinematic blast flash and glow, outward cloud motion, smoke and dust depth against the meteor train, and richer detail in the train.

## Summary of Changes
Debris runs at 65% speed. Meshes, splits, aiming, smoke and landings share the same age. The blast keeps its timing. Verified three viewports, late landings, reset and simulated reduced motion. Strict Railgun check and 27 tests passed. NEXT: Tom reviews pacing. For the next look, inspect sootT(Pm) in rock/trail.ts. One mean depth masks the whole smoke column at a pixel.
