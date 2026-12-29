---
# stimming-5pku
title: 'Gas giant dive: match sphere shading to the close approach'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-22T08:37:55Z
updated_at: 2026-12-22T08:50:03Z
parent: stimming-xznd
---

Tom: the shading and blending between the full sphere and our start scene still need improvement.

- [x] Compare the changing light and cloud patterns along the flight
- [x] Match the two views through the handoff
- [x] Verify in motion on WebGL2 and WebGPU

## Summary of Changes

The globe reads the cloud rolls and uses the same sunward slope, palette, phase and haze colour as the ammonia march. The handoff spans 9,600 to 420 km. The storm resolves ahead of the horizon.

Compared the two renders at fixed camera positions. At 4.5, 4.85 and 5.15 seconds, the mean RGB channels across each of five sampled deck strips differed by at most four levels of 255. Checked the approach on WebGL2 and WebGPU. The browser throttled during motion checks, so these are visual checks only. Build, GPU regeneration, Gas Giant type check and all 17 tests passed.

NEXT: Tom to review the approach at ?dev&planet.
