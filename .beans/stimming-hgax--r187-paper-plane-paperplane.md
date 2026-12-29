---
# stimming-hgax
title: 'r187: Paper plane (paperplane)'
status: todo
type: task
priority: low
tags:
    - tier:t2
    - score:10
    - toy:paperplane
    - strand:r187
    - lane:kimi-b
    - shelf:slate
created_at: 2026-12-08T05:20:50Z
updated_at: 2026-12-14T20:12:50Z
parent: stimming-dkf8
blocked_by:
    - stimming-mk2z
---


Move Paper plane to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgl · now 0.170 · tier T2 · 21 files, 1124 lines
Hits: PMREM or env map 4, PBR materials 14, ambient, hemisphere or probe light 2
Shared three modules: none

Watch:
- PMREM rebuilt (r186, r187): reflections look different
- ambient and hemisphere light behave the same until r188

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
