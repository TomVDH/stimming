---
# stimming-rbe5
title: 'r187: Green wave (greenwave)'
status: todo
type: task
priority: low
tags:
    - toy:greenwave
    - strand:r187
    - lane:kimi-b
    - shelf:slate
    - tier:t2
    - score:10
created_at: 2026-12-08T05:20:49Z
updated_at: 2026-12-14T20:10:14Z
parent: stimming-dkf8
blocked_by:
    - stimming-mk2z
    - stimming-nep3
---


Move Green wave to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgl · now 0.170 · tier T2 · 5 files, 1114 lines
Hits: PBR materials 8, EffectComposer passes 15, ambient, hemisphere or probe light 1
Shared three modules: flashguard-three.js

Watch:
- ambient and hemisphere light behave the same until r188

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
