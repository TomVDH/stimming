---
# stimming-ttc8
title: 'r187: Fireworks (fireworks)'
status: in-progress
type: task
priority: low
tags:
    - strand:r187
    - lane:claude
    - shelf:main
    - tier:t1
    - score:9
    - toy:fireworks
created_at: 2026-12-08T05:20:47Z
updated_at: 2026-12-29T00:20:00Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
    - stimming-3d02
---

Move Fireworks to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T1 · 2 files, 3488 lines
Hits: EffectComposer passes 20
Shared three modules: flashguard-three.js

- [x] Swap the importmap to the r187 block in docs/standards/code.md
- [x] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [x] Commit: Three r187: <Toy> (bean)

**Breaks on 0.187** (found 2026-12-23): the local bloom edits `KERNEL_RADIUS` and `gaussianCoefficients`, which three removed. The toy throws on load. Move it to `bloomPass` in `shared/three-post.ts`, or copy its `roundLayers` step.

**2026-12-29:** moved, checked in code only; no page has run in a browser yet. The local bloom edits are gone: `makeBloom` calls `bloomPass` from `shared/three-post.ts` with the hard knee, no dirt and no halation, and keeps the toy's own size rule.
