---
# stimming-cs0e
title: 'r187: Pencil sharpener (sharpener)'
status: todo
type: task
priority: low
tags:
    - tier:t2
    - score:10
    - toy:sharpener
    - strand:r187
    - lane:kimi-b
    - shelf:slate
created_at: 2026-12-08T05:20:50Z
updated_at: 2026-12-14T20:11:18Z
parent: stimming-dkf8
blocked_by:
    - stimming-mk2z
---


Move Pencil sharpener to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgl · now 0.170 · tier T2 · 19 files, 1347 lines
Hits: RoomEnvironment 3, PMREM or env map 4, PBR materials 36, ambient, hemisphere or probe light 2
Shared three modules: none

Watch:
- RoomEnvironment moved inside its scene (r183): environment light looks different
- PMREM rebuilt (r186, r187): reflections look different
- ambient and hemisphere light behave the same until r188

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
