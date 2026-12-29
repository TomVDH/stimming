---
# stimming-nxh4
title: 'r187: Zena (drone)'
status: todo
type: task
priority: low
tags:
    - shelf:lab
    - tier:t3
    - score:9
    - toy:drone
    - strand:r187
    - lane:claude
created_at: 2026-12-08T05:20:51Z
updated_at: 2026-12-14T20:11:44Z
parent: stimming-pnat
blocked_by:
    - stimming-mk2z
---


Move Zena to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf lab · renderer webgl · now 0.170 · tier T3 · 8 files, 2330 lines
Hits: onBeforeCompile 1, ShaderChunk 14, PCFSoftShadowMap 2, PMREM or env map 4, PBR materials 14, ambient, hemisphere or probe light 2
Shared three modules: none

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
