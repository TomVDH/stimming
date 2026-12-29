---
# stimming-t1fa
title: 'r187: Beer pour (beer)'
status: todo
type: task
priority: high
tags:
    - tier:t3
    - score:17
    - toy:beer
    - strand:r187
    - lane:claude
    - shelf:lab
created_at: 2026-12-08T05:20:50Z
updated_at: 2026-12-14T20:12:20Z
parent: stimming-1ls8
blocked_by:
    - stimming-mk2z
    - stimming-tgbn
---


Move Beer pour to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf lab · renderer webgpu · now 0.186.1 · tier T3 · 31 files, 4262 lines
Hits: PMREM or env map 13, ambient, hemisphere or probe light 2, TSL renames 6
Shared three modules: fire.js
WebGPU: import WebGPURenderer and node classes from three/webgpu, TSL from three/tsl; drop the 0.186.1 scope.

Watch:
- PMREM rebuilt (r186, r187): reflections look different
- ambient and hemisphere light behave the same until r188
- TSL renames: PostProcessing is RenderPipeline, PI2 is TWO_PI, varying is toVarying, label is setName, blend functions are blend*

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
