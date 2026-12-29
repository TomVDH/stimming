---
# stimming-22t0
title: 'r187: Tablecloth yank (tablecloth)'
status: todo
type: task
priority: low
tags:
    - strand:r187
    - lane:claude
    - shelf:slate
    - tier:t3
    - score:10
    - toy:tablecloth
created_at: 2026-12-08T05:20:49Z
updated_at: 2026-12-14T20:07:11Z
parent: stimming-dkf8
blocked_by:
    - stimming-mk2z
    - stimming-nep3
    - stimming-tgbn
---


Move Tablecloth yank to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgl · now 0.170 · tier T3 · 8 files, 3937 lines
Hits: onBeforeCompile 12, ShaderChunk 83, PCFSoftShadowMap 1, PMREM or env map 2, PBR materials 17, EffectComposer passes 12, ambient, hemisphere or probe light 1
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
