---
# stimming-s9tx
title: 'r187: Lit motorway (motorway)'
status: todo
type: task
priority: low
tags:
    - strand:r187
    - lane:kimi-b
    - shelf:lab
    - tier:t2
    - score:9
    - toy:motorway
created_at: 2026-12-08T05:20:52Z
updated_at: 2026-12-14T20:11:34Z
parent: stimming-pnat
blocked_by:
    - stimming-mk2z
---


Move Lit motorway to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf lab · renderer webgl · now 0.170 · tier T2 · 2 files, 2779 lines
Hits: PBR materials 12, EffectComposer passes 10, ambient, hemisphere or probe light 1
Shared three modules: none

Watch:
- ambient and hemisphere light behave the same until r188

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
