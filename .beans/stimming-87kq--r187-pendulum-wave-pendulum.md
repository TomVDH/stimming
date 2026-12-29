---
# stimming-87kq
title: 'r187: Pendulum wave (pendulum)'
status: todo
type: task
priority: normal
tags:
    - lane:kimi-a
    - strand:r187
    - shelf:main
    - tier:t2
    - toy:pendulum
created_at: 2026-12-08T05:20:45Z
updated_at: 2026-12-14T20:09:50Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
---


Move Pendulum wave to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T2 · 2 files, 1296 lines
Hits: ShaderChunk 2, PMREM or env map 3, PBR materials 2
Shared three modules: none

Watch:
- check each ShaderChunk name still exists
- PMREM rebuilt (r186, r187): reflections look different

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
