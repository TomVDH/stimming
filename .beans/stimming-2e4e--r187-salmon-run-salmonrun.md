---
# stimming-2e4e
title: 'r187: Salmon run (salmonrun)'
status: todo
type: task
priority: normal
tags:
    - shelf:main
    - tier:t3
    - score:11
    - toy:salmonrun
    - strand:r187
    - lane:claude
created_at: 2026-12-08T05:20:46Z
updated_at: 2026-12-14T20:08:58Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
---


Move Salmon run to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T3 · 20 files, 2356 lines
Hits: onBeforeCompile 4, ShaderChunk 39, PBR materials 19, ambient, hemisphere or probe light 2
Shared three modules: none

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
