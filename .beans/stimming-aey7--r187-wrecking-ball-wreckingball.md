---
# stimming-aey7
title: 'r187: Wrecking ball (wreckingball)'
status: todo
type: task
priority: low
tags:
    - strand:r187
    - lane:claude
    - shelf:slate
    - tier:t3
    - score:10
    - toy:wreckingball
created_at: 2026-12-08T05:20:49Z
updated_at: 2026-12-14T20:11:04Z
parent: stimming-dkf8
blocked_by:
    - stimming-mk2z
    - stimming-nep3
    - stimming-tgbn
---


Move Wrecking ball to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgl · now 0.170 · tier T3 · 6 files, 1872 lines
Hits: onBeforeCompile 4, ShaderChunk 41, PCFSoftShadowMap 1, PBR materials 6, EffectComposer passes 15, ambient, hemisphere or probe light 1
Shared three modules: fire.js, flashguard-three.js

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
