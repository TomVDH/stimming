---
# stimming-ubcd
title: 'r187: Glowing pickle (pickle)'
status: todo
type: task
priority: low
tags:
    - score:10
    - toy:pickle
    - strand:r187
    - lane:claude
    - shelf:slate
    - tier:t3
created_at: 2026-12-08T05:20:48Z
updated_at: 2026-12-14T20:10:52Z
parent: stimming-dkf8
blocked_by:
    - stimming-mk2z
    - stimming-nep3
---


Move Glowing pickle to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgl · now 0.170 · tier T3 · 5 files, 1393 lines
Hits: onBeforeCompile 3, ShaderChunk 24, PCFSoftShadowMap 1, PMREM or env map 3, PBR materials 8, EffectComposer passes 15, Multiply or Subtractive blending 1, ambient, hemisphere or probe light 1
Shared three modules: flashguard-three.js

Watch:
- check each onBeforeCompile patch still finds its chunk text
- check each ShaderChunk name still exists
- PCFSoftShadowMap becomes PCFShadowMap
- PMREM rebuilt (r186, r187): reflections look different
- Multiply and Subtractive blending need premultipliedAlpha (r178)
- ambient and hemisphere light behave the same until r188

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
