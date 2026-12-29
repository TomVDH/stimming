---
# stimming-5i3d
title: 'r187: Pea pod (peapod)'
status: todo
type: task
priority: low
tags:
    - strand:r187
    - lane:claude
    - shelf:lab
    - tier:t3
    - score:9
    - toy:peapod
created_at: 2026-12-08T05:20:51Z
updated_at: 2026-12-14T20:10:25Z
parent: stimming-pnat
blocked_by:
    - stimming-mk2z
    - stimming-nep3
---


Move Pea pod to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf lab · renderer webgl · now 0.170 · tier T3 · 5 files, 1582 lines
Hits: onBeforeCompile 4, ShaderChunk 12, PBR materials 5, EffectComposer passes 12, ambient, hemisphere or probe light 1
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
