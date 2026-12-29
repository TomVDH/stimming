---
# stimming-i8dz
title: 'r187: Galaxy (galaxy)'
status: todo
type: task
priority: high
tags:
    - tier:t1
    - score:17
    - toy:galaxy
    - strand:r187
    - lane:claude
    - shelf:main
created_at: 2026-12-08T05:20:47Z
updated_at: 2026-12-14T20:12:16Z
parent: stimming-1ls8
blocked_by:
    - stimming-mk2z
---


Move Galaxy to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgpu · now 0.186.1 · tier T1 · 1 files, 2107 lines
Hits: TSL renames 7
Shared three modules: none
WebGPU: import WebGPURenderer and node classes from three/webgpu, TSL from three/tsl; drop the 0.186.1 scope.

Watch:
- TSL renames: PostProcessing is RenderPipeline, PI2 is TWO_PI, varying is toVarying, label is setName, blend functions are blend*

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
