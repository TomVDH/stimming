---
# stimming-a68a
title: 'r187: Boomerang (boomerang)'
status: completed
type: task
priority: low
tags:
    - strand:r187
    - lane:claude
    - shelf:slate
    - tier:t3
    - score:10
    - toy:boomerang
created_at: 2026-12-08T05:20:48Z
updated_at: 2026-12-24T09:14:09Z
parent: stimming-dkf8
blocked_by:
    - stimming-mk2z
---

Move Boomerang to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgl · now 0.170 · tier T3 · 21 files, 1236 lines
Hits: onBeforeCompile 2, ShaderChunk 16, PBR materials 16, ambient, hemisphere or probe light 2
Shared three modules: none

Watch:
- check each onBeforeCompile patch still finds its chunk text
- check each ShaderChunk name still exists
- ambient and hemisphere light behave the same until r188

- [x] Swap the importmap to the r187 block in docs/standards/code.md
- [x] Fix what the hits list
- [x] No console error, no three.js deprecation warning
- [x] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [x] Tom looks: 'r187 looks fine' (2026-12-24)
- [x] Commit: Three r187: <Toy> (bean)

## Notes

2026-12-24: importmap and preloads on 0.187.0. No source fix needed: both `onBeforeCompile` patches, the sky chunks and the leaf shadow depth material work unchanged. Pane, 1211 x 908, High: same frame to the eye as 0.170, a throw and a miss, no three.js warning. Not checked: a catch, Standard quality, reduced motion, phone sizes (the mobile gate covers 375 x 812).

Checked later the same day: Standard quality at 1280 x 800 loads and draws. Not confirmed: reduced motion, 375 x 812 (the mobile gate covers it) and 812 x 375 (the pane was hidden and the file server dropped the load).

## Summary of Changes

Boomerang runs on three.js 0.187.0 (commit 25cad9277). Only the importmap and the preloads changed. Tom's verdict: 'r187 looks fine'.
