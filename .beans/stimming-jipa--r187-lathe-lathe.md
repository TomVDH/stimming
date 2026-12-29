---
# stimming-jipa
title: 'r187: Lathe (lathe)'
status: todo
type: task
priority: low
tags:
    - shelf:slate
    - tier:t3
    - score:10
    - toy:lathe
    - strand:r187
    - lane:claude
created_at: 2026-12-08T05:20:48Z
updated_at: 2026-12-14T20:12:15Z
parent: stimming-dkf8
blocked_by:
    - stimming-mk2z
---


Move Lathe to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgl · now 0.170 · tier T3 · 22 files, 2801 lines
Hits: onBeforeCompile 1, ShaderChunk 16, RoomEnvironment 3, PMREM or env map 18, PBR materials 25, ambient, hemisphere or probe light 2
Shared three modules: none

Watch:
- check each onBeforeCompile patch still finds its chunk text
- check each ShaderChunk name still exists
- RoomEnvironment moved inside its scene (r183): environment light looks different
- PMREM rebuilt (r186, r187): reflections look different
- ambient and hemisphere light behave the same until r188

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
