---
# stimming-4y67
title: 'r187: Train Ride (trainride)'
status: in-progress
type: task
priority: normal
tags:
    - strand:r187
    - lane:claude
    - shelf:main
    - tier:t3
    - score:11
    - toy:trainride
created_at: 2026-12-08T05:20:46Z
updated_at: 2026-12-29T00:20:00Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
---

Move Train Ride to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T3 · 49 files, 9526 lines
Hits: EffectComposer passes 12
Shared three modules: none

- [x] Swap the importmap to the r187 block in docs/standards/code.md
- [x] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [x] Commit: Three r187: <Toy> (bean)

Border Run (`benelux/index.html`) loads this bundle: move its importmap and modulepreload links in the same commit (was stimming-afrs).

**2026-12-29:** moved, checked in code only; no page has run in a browser yet. Border Run moved in the same commit. The rain pane shares the GL context and reads `__webglTexture` and `__webglFramebuffer`; 0.187 still keeps both. Look at the rain on the glass first.
