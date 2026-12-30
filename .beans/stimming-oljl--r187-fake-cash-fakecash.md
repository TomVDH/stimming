---
# stimming-oljl
title: 'r187: Fake Cash (fakecash)'
status: in-progress
type: task
priority: normal
tags:
    - strand:r187
    - lane:claude
    - shelf:main
    - tier:t3
    - score:11
    - toy:fakecash
created_at: 2026-12-08T05:20:45Z
updated_at: 2026-12-29T00:20:00Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
---

Move Fake Cash to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T3 · 11 files, 4032 lines
Hits: setViewport or setScissor 1
Shared three modules: none

Watch:
- setViewport and setScissor on a render target no longer scale by the pixel ratio (r187): pass device pixels

- [x] Swap the importmap to the r187 block in docs/standards/code.md
- [x] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [x] Commit: Three r187: <Toy> (bean)

**2026-12-29:** moved, checked in code only; no page has run in a browser yet. The hit was a false match: `setViewport` is the inspector's own method. Only the importmap moves.
