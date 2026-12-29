---
# stimming-ejs8
title: 'r187: Bread Machine (broodsnijder)'
status: todo
type: task
priority: low
tags:
    - lane:claude
    - shelf:lab
    - tier:t3
    - score:9
    - toy:broodsnijder
    - toy:bread
    - strand:r187
created_at: 2026-12-08T05:20:51Z
updated_at: 2026-12-14T20:13:09Z
parent: stimming-pnat
blocked_by:
    - stimming-mk2z
---


Move Bread Machine to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf lab · renderer webgl · now 0.170 · tier T3 · 11 files, 6375 lines
Hits: ShaderChunk 6, PCFSoftShadowMap 1, RoomEnvironment 3, PMREM or env map 3, PBR materials 55, CapsuleGeometry 1, ambient, hemisphere or probe light 2
Shared three modules: none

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
