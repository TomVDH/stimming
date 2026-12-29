---
# stimming-5meh
title: 'r187: Snow globe (snow)'
status: todo
type: task
priority: normal
tags:
    - shelf:main
    - tier:t2
    - lane:kimi-a
    - strand:r187
    - toy:snow
created_at: 2026-12-08T05:20:46Z
updated_at: 2026-12-14T20:12:37Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
    - stimming-nep3
---


Move Snow globe to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T2 · 2 files, 1270 lines
Hits: ShaderChunk 4, PCFSoftShadowMap 1, RoomEnvironment 1, PMREM or env map 3, PBR materials 11, EffectComposer passes 24, CapsuleGeometry 1, ambient, hemisphere or probe light 1
Shared three modules: flashguard-three.js

Watch:
- check each ShaderChunk name still exists
- PCFSoftShadowMap becomes PCFShadowMap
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
