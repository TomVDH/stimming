---
# stimming-9otv
title: 'r187: Deep Field (deepfield)'
status: todo
type: task
priority: high
tags:
    - tier:t3
    - score:17
    - toy:deepfield
    - strand:r187
    - lane:claude
    - shelf:slate
created_at: 2026-12-08T05:20:48Z
updated_at: 2026-12-14T20:11:45Z
parent: stimming-1ls8
blocked_by:
    - stimming-85kd
    - stimming-mk2z
---


Move Deep Field to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgpu · now 0.186.1 · tier T3 · 41 files, 8966 lines
Hits: TSL renames 62
Shared three modules: probecam-tsl.js
WebGPU: import WebGPURenderer and node classes from three/webgpu, TSL from three/tsl; drop the 0.186.1 scope.

Watch:
- TSL renames: PostProcessing is RenderPipeline, PI2 is TWO_PI, varying is toVarying, label is setName, blend functions are blend*

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
