---
# stimming-lecw
title: 'r187: Broodautomaat (bread)'
status: todo
type: task
priority: normal
tags:
    - score:11
    - toy:bread
    - strand:r187
    - lane:kimi-a
    - shelf:main
    - tier:t2
created_at: 2026-12-08T05:20:46Z
updated_at: 2026-12-14T20:06:17Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
    - stimming-nep3
---


Move Broodautomaat to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T2 · 1 files, 1665 lines
Hits: PCFSoftShadowMap 1, PBR materials 19, EffectComposer passes 14, CapsuleGeometry 1, ambient, hemisphere or probe light 1
Shared three modules: flashguard-three.js

Watch:
- PCFSoftShadowMap becomes PCFShadowMap
- CapsuleGeometry: length is now height (r176)
- ambient and hemisphere light behave the same until r188

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
