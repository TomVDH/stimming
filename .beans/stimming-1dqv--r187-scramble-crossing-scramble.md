---
# stimming-1dqv
title: 'r187: Scramble crossing (scramble)'
status: todo
type: task
priority: low
tags:
    - shelf:slate
    - tier:t3
    - score:10
    - toy:scramble
    - strand:r187
    - lane:claude
created_at: 2026-12-08T05:20:49Z
updated_at: 2026-12-14T20:12:04Z
parent: stimming-dkf8
blocked_by:
    - stimming-mk2z
---


Move Scramble crossing to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgl · now 0.170 · tier T3 · 34 files, 3610 lines
Hits: onBeforeCompile 2, ShaderChunk 29, PCFSoftShadowMap 2, PBR materials 24, CapsuleGeometry 2, ambient, hemisphere or probe light 2
Shared three modules: none

Watch:
- check each onBeforeCompile patch still finds its chunk text
- check each ShaderChunk name still exists
- PCFSoftShadowMap becomes PCFShadowMap
- CapsuleGeometry: length is now height (r176)
- ambient and hemisphere light behave the same until r188

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
