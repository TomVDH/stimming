---
# stimming-0864
title: 'r187: Night vision (nvg)'
status: todo
type: task
priority: low
tags:
    - tier:t3
    - score:9
    - toy:nvg
    - strand:r187
    - lane:claude
    - shelf:lab
created_at: 2026-12-08T05:20:51Z
updated_at: 2026-12-14T20:11:20Z
parent: stimming-pnat
blocked_by:
    - stimming-mk2z
---


Move Night vision to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf lab · renderer webgl · now 0.170 · tier T3 · 7 files, 2818 lines
Hits: onBeforeCompile 3, ShaderChunk 5, PCFSoftShadowMap 1, CapsuleGeometry 9, ambient, hemisphere or probe light 4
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
