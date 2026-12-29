---
# stimming-c79y
title: 'r187: Ice breach (icebreach)'
status: todo
type: task
priority: low
tags:
    - lane:claude
    - shelf:lab
    - tier:t3
    - score:9
    - toy:icebreach
    - toy:ice
    - strand:r187
created_at: 2026-12-08T05:20:51Z
updated_at: 2026-12-14T20:11:47Z
parent: stimming-pnat
blocked_by:
    - stimming-mk2z
    - stimming-nep3
    - stimming-tgbn
---


Move Ice breach to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf lab · renderer webgl · now 0.170 · tier T3 · 9 files, 2170 lines
Hits: onBeforeCompile 3, ShaderChunk 36, PCFSoftShadowMap 1, PMREM or env map 2, PBR materials 4, EffectComposer passes 13, ambient, hemisphere or probe light 1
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
