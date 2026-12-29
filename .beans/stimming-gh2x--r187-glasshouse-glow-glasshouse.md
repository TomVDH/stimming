---
# stimming-gh2x
title: 'r187: Glasshouse glow (glasshouse)'
status: todo
type: task
priority: low
tags:
    - strand:r187
    - lane:claude
    - shelf:lab
    - toy:glasshouse
created_at: 2026-12-23T08:13:32Z
updated_at: 2026-12-23T08:13:32Z
parent: stimming-pnat
blocked_by:
    - stimming-3d02
---

Move Glasshouse glow to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Added 2026-12-23: the toy came after the audit of 2026-12-07.

Shelf lab · renderer webgl · now 0.170

Bloom comes from `shared/three-post.ts`, which runs on both versions.

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
