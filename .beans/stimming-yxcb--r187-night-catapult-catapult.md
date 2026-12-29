---
# stimming-yxcb
title: 'r187: Night catapult (catapult)'
status: todo
type: task
priority: high
tags:
    - strand:r187
    - lane:claude
    - shelf:slate
    - tier:t1
    - score:17
    - toy:catapult
created_at: 2026-12-08T05:20:50Z
updated_at: 2026-12-14T20:06:48Z
parent: stimming-1ls8
blocked_by:
    - stimming-mk2z
---


Move Night catapult to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgpu · now 0.186.1 · tier T1 · 2 files, 633 lines
Hits: ambient, hemisphere or probe light 1
Shared three modules: none
WebGPU: import WebGPURenderer and node classes from three/webgpu, TSL from three/tsl; drop the 0.186.1 scope.

Watch:
- ambient and hemisphere light behave the same until r188

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
