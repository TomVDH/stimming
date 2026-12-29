---
# stimming-km41
title: 'r187: Bubble wand (bubbles)'
status: todo
type: task
priority: normal
tags:
    - tier:t2
    - score:11
    - toy:bubbles
    - strand:r187
    - lane:kimi-a
    - shelf:main
created_at: 2026-12-08T05:20:47Z
updated_at: 2026-12-14T20:08:23Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
---


Move Bubble wand to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T2 · 2 files, 1387 lines
Hits: RoomEnvironment 7, PMREM or env map 1, PBR materials 1, CapsuleGeometry 1
Shared three modules: none

Watch:
- RoomEnvironment moved inside its scene (r183): environment light looks different
- PMREM rebuilt (r186, r187): reflections look different
- CapsuleGeometry: length is now height (r176)

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
