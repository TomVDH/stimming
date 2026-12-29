---
# stimming-1ngl
title: 'r187: Fire (fire)'
status: todo
type: task
priority: high
tags:
    - shelf:main
    - tier:t2
    - score:17
    - toy:fire
    - strand:r187
    - lane:claude
created_at: 2026-12-08T05:20:47Z
updated_at: 2026-12-14T20:11:12Z
parent: stimming-1ls8
blocked_by:
    - stimming-mk2z
    - stimming-tgbn
---


Move Fire to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgpu · now 0.186.1 · tier T2 · 3 files, 1411 lines
Hits: PBR materials 7
Shared three modules: fire.js
WebGPU: import WebGPURenderer and node classes from three/webgpu, TSL from three/tsl; drop the 0.186.1 scope.

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
