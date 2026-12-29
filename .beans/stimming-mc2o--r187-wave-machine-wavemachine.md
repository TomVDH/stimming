---
# stimming-mc2o
title: 'r187: Wave machine (wavemachine)'
status: todo
type: task
priority: normal
tags:
    - toy:wavemachine
    - strand:r187
    - lane:claude
    - shelf:main
    - tier:t3
    - score:11
created_at: 2026-12-08T05:20:46Z
updated_at: 2026-12-14T20:12:05Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
    - stimming-nep3
---


Move Wave machine to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T3 · 5 files, 1032 lines
Hits: onBeforeCompile 1, ShaderChunk 10, PCFSoftShadowMap 1, RoomEnvironment 3, PMREM or env map 3, PBR materials 6, EffectComposer passes 12, ambient, hemisphere or probe light 1
Shared three modules: flashguard-three.js

Watch:
- check each onBeforeCompile patch still finds its chunk text
- check each ShaderChunk name still exists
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
