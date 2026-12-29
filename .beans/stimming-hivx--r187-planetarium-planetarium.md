---
# stimming-hivx
title: 'r187: Planetarium (planetarium)'
status: todo
type: task
priority: high
tags:
    - strand:r187
    - lane:claude
    - shelf:lab
    - tier:t3
    - score:17
    - toy:planetarium
created_at: 2026-12-08T05:20:52Z
updated_at: 2026-12-14T20:08:20Z
parent: stimming-1ls8
blocked_by:
    - stimming-85kd
    - stimming-mk2z
    - stimming-tgbn
---


Move Planetarium to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf lab · renderer webgpu · now 0.186.1 · tier T3 · 90 files, 9299 lines
Hits: PBR materials 2, ambient, hemisphere or probe light 2, TSL renames 5
Shared three modules: fire.js, probecam-tsl.js
WebGPU: import WebGPURenderer and node classes from three/webgpu, TSL from three/tsl; drop the 0.186.1 scope.

Watch:
- ambient and hemisphere light behave the same until r188
- TSL renames: PostProcessing is RenderPipeline, PI2 is TWO_PI, varying is toVarying, label is setName, blend functions are blend*

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
