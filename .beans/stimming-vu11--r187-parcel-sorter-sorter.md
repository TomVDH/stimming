---
# stimming-vu11
title: 'r187: Parcel sorter (sorter)'
status: todo
type: task
priority: low
tags:
    - strand:r187
    - lane:claude
    - shelf:slate
    - tier:t3
    - score:10
    - toy:sorter
created_at: 2026-12-08T05:20:49Z
updated_at: 2026-12-23T08:13:32Z
parent: stimming-dkf8
blocked_by:
    - stimming-mk2z
---

Move Parcel sorter to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgl · now 0.170 · tier T3 · 41 files, 3249 lines
Hits: onBeforeCompile 1, ShaderChunk 11, RoomEnvironment 3, PMREM or env map 8, PBR materials 19, ambient, hemisphere or probe light 4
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

**Breaks on 0.187** (found 2026-12-23): three always makes `vColor` a vec4 now. This toy reads it as a vec3 in a shader patch, so the shader does not compile. Write `vColor.rgb`.
