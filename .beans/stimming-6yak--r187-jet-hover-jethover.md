---
# stimming-6yak
title: 'r187: Jet hover (jethover)'
status: todo
type: task
priority: high
tags:
    - toy:jethover
    - strand:r187
    - lane:claude
    - shelf:slate
    - tier:t3
    - score:17
created_at: 2026-12-08T05:20:48Z
updated_at: 2026-12-14T20:12:22Z
parent: stimming-1ls8
blocked_by:
    - stimming-mk2z
    - stimming-tgbn
---


Move Jet hover to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgpu · now 0.186.1 · tier T3 · 14 files, 6360 lines
Hits: PBR materials 11, CapsuleGeometry 2, ambient, hemisphere or probe light 1
Shared three modules: fire.js
WebGPU: import WebGPURenderer and node classes from three/webgpu, TSL from three/tsl; drop the 0.186.1 scope.

Watch:
- CapsuleGeometry: length is now height (r176)
- ambient and hemisphere light behave the same until r188

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
