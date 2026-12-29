---
# stimming-7mes
title: 'r187: Glass (glass)'
status: todo
type: task
priority: normal
tags:
    - strand:r187
    - lane:claude
    - shelf:main
    - tier:t3
    - score:11
    - toy:glass
created_at: 2026-12-08T05:20:45Z
updated_at: 2026-12-14T20:09:03Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
    - stimming-nep3
---


Move Glass to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T3 · 2 files, 2934 lines
Hits: onBeforeCompile 2, ShaderChunk 24, RoomEnvironment 9, PMREM or env map 2, PBR materials 6, EffectComposer passes 29
Shared three modules: flashguard-three.js

Watch:
- check each onBeforeCompile patch still finds its chunk text
- check each ShaderChunk name still exists
- RoomEnvironment moved inside its scene (r183): environment light looks different
- PMREM rebuilt (r186, r187): reflections look different

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
