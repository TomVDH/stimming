---
# stimming-97vh
title: 'Gas giant dive: plasma streaming around the heat shield on entry'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-21T08:18:23Z
updated_at: 2026-12-21T08:37:53Z
parent: stimming-xznd
---

Tom: redo the atmospheric entry flames with the liquid fire shader as inspiration.
- [x] Inspect the shared fire models and the entry pass.
- [x] Shape and light the bow shock around the viewport.
- [x] Check entry, cooling, reduced motion and both renderers.

Tom: big shards of fire that shoot up beside the capsule.
- [x] Try separate high-speed sheets. Tom rejected the result.
- [x] Tom: refine the original volumetric burn instead.

## Summary of Changes

Kept the original 1.2 m plasma volume and flame colours. The gas bends out from the shield. Close folds glow through the softer flow and refract the planet. The burn rises below 200 km, peaks at 158 to 147 km and clears at 110 km. The Dev replay builds and cools.

Verified WebGPU, WebGL2, reduced motion and the burn and cooling at entry. Checked 1280 by 800, 375 by 812 and 812 by 375. Shader generation, build, toy TypeScript, six depth tests, syntax and whitespace passed.

NEXT: Tom to judge the refined volume in motion from ?dev&alt=205.
