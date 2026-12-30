---
# stimming-95tx
title: 'r187: Fruit slice (fruit)'
status: in-progress
type: task
priority: normal
tags:
    - tier:t2
    - lane:claude
    - strand:r187
    - shelf:main
    - toy:fruit
created_at: 2026-12-08T05:20:45Z
updated_at: 2026-12-29T00:20:00Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
    - stimming-3d02
---

Move Fruit slice to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T2 · 29 files, 5034 lines
Hits: ShaderChunk 1, EffectComposer passes 3
Shared three modules: flashguard-three.js

Watch:
- check each ShaderChunk name still exists

- [x] Swap the importmap to the r187 block in docs/standards/code.md
- [x] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [x] Commit: Three r187: <Toy> (bean)

**2026-12-29:** moved, checked in code only; no page has run in a browser yet. Bloom strength squared (0.32). No patch uses a renamed chunk.
