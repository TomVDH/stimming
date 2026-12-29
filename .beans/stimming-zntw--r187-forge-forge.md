---
# stimming-zntw
title: 'r187: Forge (forge)'
status: todo
type: task
priority: normal
tags:
    - score:11
    - toy:forge
    - strand:r187
    - lane:claude
    - shelf:main
    - tier:t3
created_at: 2026-12-08T05:20:45Z
updated_at: 2026-12-14T20:09:43Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
    - stimming-nep3
    - stimming-tgbn
---


Move Forge to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T3 · 8 files, 2555 lines
Hits: onBeforeCompile 4, ShaderChunk 20, PCFSoftShadowMap 1, PMREM or env map 6, PBR materials 14, EffectComposer passes 14, ambient, hemisphere or probe light 1
Shared three modules: fire.js, flashguard-three.js

Watch:
- check each onBeforeCompile patch still finds its chunk text
- check each ShaderChunk name still exists
- PCFSoftShadowMap becomes PCFShadowMap
- PMREM rebuilt (r186, r187): reflections look different
- ambient and hemisphere light behave the same until r188

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
