---
# stimming-h6gz
title: 'r187: Hydraulic press (press)'
status: todo
type: task
priority: low
tags:
    - toy:press
    - strand:r187
    - lane:kimi-b
    - shelf:slate
    - tier:t2
    - score:10
created_at: 2026-12-08T05:20:50Z
updated_at: 2026-12-14T20:09:57Z
parent: stimming-dkf8
blocked_by:
    - stimming-mk2z
---


Move Hydraulic press to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgl · now 0.170 · tier T2 · 49 files, 4729 lines
Hits: RoomEnvironment 3, PMREM or env map 54, PBR materials 86, CapsuleGeometry 2, ambient, hemisphere or probe light 2
Shared three modules: none

Watch:
- RoomEnvironment moved inside its scene (r183): environment light looks different
- PMREM rebuilt (r186, r187): reflections look different
- CapsuleGeometry: length is now height (r176)
- ambient and hemisphere light behave the same until r188

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
