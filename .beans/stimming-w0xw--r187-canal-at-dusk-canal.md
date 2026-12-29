---
# stimming-w0xw
title: 'r187: Canal at dusk (canal)'
status: todo
type: task
priority: low
tags:
    - strand:r187
    - lane:claude
    - shelf:lab
    - tier:t1
    - score:7
    - toy:canal
created_at: 2026-12-08T05:20:52Z
updated_at: 2026-12-23T08:13:32Z
parent: stimming-pnat
blocked_by:
    - stimming-mk2z
    - stimming-3d02
---

Move Canal at dusk to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf lab · renderer webgl · now 0.170 · tier T1 · 1 files, 3340 lines
Hits: EffectComposer passes 12
Shared three modules: flashguard-three.js

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)

**Breaks on 0.187** (found 2026-12-23): the local bloom edits `KERNEL_RADIUS` and `gaussianCoefficients`, which three removed. The toy throws on load. Move it to `bloomPass` in `shared/three-post.ts`, or copy its `roundLayers` step.
