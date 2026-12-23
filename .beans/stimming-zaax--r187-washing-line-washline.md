---
# stimming-zaax
title: 'r187: Washing line (washline)'
status: in-progress
type: task
priority: normal
tags:
    - strand:r187
    - lane:claude
    - shelf:main
    - tier:t3
    - score:11
created_at: 2026-12-08T05:20:46Z
updated_at: 2026-12-23T08:13:32Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
    - stimming-3d02
---

Move Washing line to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T3 · 13 files, 7049 lines
Hits: onBeforeCompile 8, ShaderChunk 54, PCFSoftShadowMap 2, PMREM or env map 3, PBR materials 93, EffectComposer passes 44, ambient, hemisphere or probe light 4
Shared three modules: flashguard-three.js

Watch:
- check each onBeforeCompile patch still finds its chunk text
- check each ShaderChunk name still exists
- PCFSoftShadowMap becomes PCFShadowMap
- PMREM rebuilt (r186, r187): reflections look different
- ambient and hemisphere light behave the same until r188

- [x] Swap the importmap to the r187 block in docs/standards/code.md
- [x] Fix what the hits list (checked in code, not yet in a browser)
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
