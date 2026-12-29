---
# stimming-xwpm
title: 'r187: Soap cutting (soap)'
status: todo
type: task
priority: normal
tags:
    - toy:soap
    - strand:r187
    - lane:claude
    - shelf:main
    - tier:t3
    - score:11
created_at: 2026-12-08T05:20:46Z
updated_at: 2026-12-14T20:09:06Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
---


Move Soap cutting to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T3 · 2 files, 2890 lines
Hits: onBeforeCompile 2, ShaderChunk 26, RoomEnvironment 9, PMREM or env map 3, PBR materials 6
Shared three modules: none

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
