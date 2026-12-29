---
# stimming-qm28
title: 'r187: Spark wheel (spark)'
status: todo
type: task
priority: high
tags:
    - score:17
    - toy:spark
    - strand:r187
    - lane:claude
    - shelf:main
    - tier:t2
created_at: 2026-12-08T05:20:47Z
updated_at: 2026-12-14T20:11:55Z
parent: stimming-1ls8
blocked_by:
    - stimming-mk2z
---


Move Spark wheel to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgpu · now 0.186.1 · tier T2 · 3 files, 2019 lines
Hits: RoomEnvironment 4, PMREM or env map 9, PBR materials 10, TSL renames 12
Shared three modules: none
WebGPU: import WebGPURenderer and node classes from three/webgpu, TSL from three/tsl; drop the 0.186.1 scope.

Watch:
- RoomEnvironment moved inside its scene (r183): environment light looks different
- PMREM rebuilt (r186, r187): reflections look different
- TSL renames: PostProcessing is RenderPipeline, PI2 is TWO_PI, varying is toVarying, label is setName, blend functions are blend*

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
