---
# stimming-fnjj
title: 'r187: Beach walker (walker)'
status: todo
type: task
priority: normal
tags:
    - score:11
    - toy:walker
    - strand:r187
    - lane:claude
    - shelf:main
    - tier:t3
created_at: 2026-12-08T05:20:46Z
updated_at: 2026-12-14T20:06:57Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
    - stimming-nep3
---


Move Beach walker to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T3 · 1 files, 2060 lines
Hits: onBeforeCompile 1, ShaderChunk 4, PCFSoftShadowMap 1, PBR materials 2, EffectComposer passes 5, ambient, hemisphere or probe light 1
Shared three modules: flashguard-three.js

Watch:
- check each onBeforeCompile patch still finds its chunk text
- check each ShaderChunk name still exists
- PCFSoftShadowMap becomes PCFShadowMap
- ambient and hemisphere light behave the same until r188

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
