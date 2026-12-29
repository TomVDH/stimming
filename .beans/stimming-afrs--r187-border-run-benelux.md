---
# stimming-afrs
title: 'r187: Border Run (benelux)'
status: scrapped
type: task
priority: low
tags:
    - strand:r187
    - lane:claude
    - shelf:lab
    - tier:t3
    - score:9
    - toy:benelux
created_at: 2026-12-08T05:20:50Z
updated_at: 2026-12-23T08:13:32Z
parent: stimming-pnat
blocked_by:
    - stimming-mk2z
---

Move Border Run to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf lab · renderer webgl · now 0.170 · tier T3 · 1 files, 108 lines
Hits: EffectComposer passes 3
Shared three modules: none

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)

## Reasons for Scrapping

Folded into Train Ride, stimming-4y67: this page loads trainride/dist/main.js, so both pages move in one commit (Tom, 2026-12-23).
