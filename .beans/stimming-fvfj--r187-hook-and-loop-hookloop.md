---
# stimming-fvfj
title: 'r187: Hook and loop (hookloop)'
status: todo
type: task
priority: normal
tags:
    - lane:claude
    - shelf:main
    - tier:t3
    - score:11
    - toy:hookloop
    - strand:r187
created_at: 2026-12-08T05:20:45Z
updated_at: 2026-12-14T20:13:04Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
    - stimming-nep3
---


Move Hook and loop to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T3 · 5 files, 1476 lines
Hits: onBeforeCompile 5, ShaderChunk 44, PBR materials 6, EffectComposer passes 12, ambient, hemisphere or probe light 1
Shared three modules: flashguard-three.js

Watch:
- check each onBeforeCompile patch still finds its chunk text
- check each ShaderChunk name still exists
- ambient and hemisphere light behave the same until r188

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
