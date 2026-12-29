---
# stimming-noep
title: 'r187: Lonely light (crossroads)'
status: todo
type: task
priority: low
tags:
    - shelf:slate
    - tier:t2
    - score:10
    - toy:crossroads
    - strand:r187
    - lane:kimi-b
created_at: 2026-12-08T05:20:49Z
updated_at: 2026-12-14T20:09:44Z
parent: stimming-dkf8
blocked_by:
    - stimming-3d02
    - stimming-mk2z
    - stimming-nep3
---


Move Lonely light to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgl · now 0.170 · tier T2 · 19 files, 2575 lines
Hits: PCFSoftShadowMap 2, RoomEnvironment 3, PMREM or env map 4, PBR materials 39, EffectComposer passes 15, ambient, hemisphere or probe light 3
Shared three modules: flashguard-three.js, three-post.js

Watch:
- PCFSoftShadowMap becomes PCFShadowMap
- RoomEnvironment moved inside its scene (r183): environment light looks different
- PMREM rebuilt (r186, r187): reflections look different
- ambient and hemisphere light behave the same until r188

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
