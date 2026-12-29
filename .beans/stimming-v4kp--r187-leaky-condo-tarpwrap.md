---
# stimming-v4kp
title: 'r187: Leaky condo (tarpwrap)'
status: todo
type: task
priority: low
tags:
    - lane:claude
    - shelf:lab
    - tier:t3
    - score:9
    - toy:tarpwrap
    - strand:r187
created_at: 2026-12-08T05:20:52Z
updated_at: 2026-12-14T20:09:12Z
parent: stimming-pnat
blocked_by:
    - stimming-1iyx
    - stimming-mk2z
    - stimming-nep3
    - stimming-yggb
---


Move Leaky condo to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf lab · renderer webgl · now 0.170 · tier T3 · 4 files, 1533 lines
Hits: onBeforeCompile 1, ShaderChunk 10, PBR materials 6, EffectComposer passes 12, ambient, hemisphere or probe light 2
Shared three modules: cars.js, flashguard-three.js, megacity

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
