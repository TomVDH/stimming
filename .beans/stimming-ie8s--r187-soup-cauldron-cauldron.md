---
# stimming-ie8s
title: 'r187: Soup cauldron (cauldron)'
status: todo
type: task
priority: high
tags:
    - strand:r187
    - lane:claude
    - shelf:main
    - tier:t3
    - score:17
    - toy:cauldron
created_at: 2026-12-08T05:20:44Z
updated_at: 2026-12-14T20:11:39Z
parent: stimming-1ls8
blocked_by:
    - stimming-mk2z
---


Move Soup cauldron to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgpu · now 0.186.1 · tier T3 · 96 files, 12658 lines
Hits: PMREM or env map 3, CapsuleGeometry 2, ambient, hemisphere or probe light 4, TSL renames 2
Shared three modules: none
WebGPU: import WebGPURenderer and node classes from three/webgpu, TSL from three/tsl; drop the 0.186.1 scope.

Watch:
- PMREM rebuilt (r186, r187): reflections look different
- CapsuleGeometry: length is now height (r176)
- ambient and hemisphere light behave the same until r188
- TSL renames: PostProcessing is RenderPipeline, PI2 is TWO_PI, varying is toVarying, label is setName, blend functions are blend*

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
