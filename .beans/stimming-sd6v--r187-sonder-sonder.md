---
# stimming-sd6v
title: 'r187: Sonder (sonder)'
status: todo
type: task
priority: high
tags:
    - strand:r187
    - lane:claude
    - shelf:main
    - toy:sonder
created_at: 2026-12-23T08:13:32Z
updated_at: 2026-12-23T08:13:32Z
parent: stimming-1ls8
blocked_by:
    - stimming-3d02
---

Move Sonder to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Added 2026-12-23: the toy came after the audit of 2026-12-07.

Shelf main · renderer webgpu · now 0.186.1

`webgl.html` is on 0.170 and moves in the same commit; so do `plan.html`, `sheet.html` and `viewer.html`.

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
