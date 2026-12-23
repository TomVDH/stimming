---
# stimming-2t03
title: 'r187: Phaeton (phaeton)'
status: in-progress
type: task
priority: low
tags:
    - strand:r187
    - lane:claude
    - shelf:lab
    - tier:t3
    - score:9
created_at: 2026-12-08T05:20:51Z
updated_at: 2026-12-23T08:13:32Z
parent: stimming-pnat
blocked_by:
    - stimming-mk2z
    - stimming-3d02
---

Move Phaeton to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf lab · renderer webgl · now 0.170 · tier T3 · 8 files, 4138 lines
Hits: onBeforeCompile 6, ShaderChunk 40, PCFSoftShadowMap 2, PMREM or env map 6, PBR materials 48, EffectComposer passes 28, CapsuleGeometry 4, ambient, hemisphere or probe light 1
Shared three modules: flashguard-three.js

Watch:
- check each onBeforeCompile patch still finds its chunk text
- check each ShaderChunk name still exists
- PCFSoftShadowMap becomes PCFShadowMap
- PMREM rebuilt (r186, r187): reflections look different
- CapsuleGeometry: length is now height (r176)
- ambient and hemisphere light behave the same until r188

- [x] Swap the importmap to the r187 block in docs/standards/code.md
- [x] Fix what the hits list (checked in code, not yet in a browser)
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
