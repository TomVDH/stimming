---
# stimming-q76o
title: 'r187: Terrarium (terrarium)'
status: completed
type: task
priority: low
tags:
    - strand:r187
    - lane:claude
    - shelf:slate
    - tier:t3
    - score:10
    - toy:terrarium
created_at: 2026-12-08T05:20:49Z
updated_at: 2026-12-24T18:45:48Z
parent: stimming-dkf8
blocked_by:
    - stimming-mk2z
---

Move Terrarium to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgl · now 0.170 · tier T3 · 5 files, 2251 lines
Hits: onBeforeCompile 8, ShaderChunk 64, PMREM or env map 5, PBR materials 33, EffectComposer passes 9, CapsuleGeometry 1, ambient, hemisphere or probe light 3
Shared three modules: none

Watch:
- check each onBeforeCompile patch still finds its chunk text
- check each ShaderChunk name still exists
- PMREM rebuilt (r186, r187): reflections look different
- CapsuleGeometry: length is now height (r176)
- ambient and hemisphere light behave the same until r188

- [x] Swap the importmap to the r187 block in docs/standards/code.md
- [x] Fix what the hits list
- [x] No console error, no three.js deprecation warning
- [x] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [x] Tom looks (2026-12-24: clean)
- [x] Commit: Three r187: <Toy> (bean) (5f33acf73)

## Checks (2026-12-24, in-app pane)

Standard and High at 1280 x 800, 375 x 812 and 812 x 375: a mist runs, no page error, no three.js warning. Reduced motion, switched on in the loaded page: a mist puts the drops on at once and a tap swings nothing. Not checked: a page load with the OS setting on.

Seen, not from r187 by evidence: one or two beads draw as dark indigo discs during a mist on Standard; wet moss shows fine white speckle.

## Summary of Changes

Terrarium runs on three.js r187 (commit 5f33acf73). Checked on Standard and High at three sizes and with reduced motion. The dark discs found in the check were fixed in stimming-tzlf.
