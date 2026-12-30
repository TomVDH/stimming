---
# stimming-et64
title: 'r187: Balloon letters (balloons)'
status: todo
type: task
priority: normal
tags:
    - strand:r187
    - lane:claude
    - shelf:main
    - tier:t3
    - score:11
    - toy:balloons
created_at: 2026-12-08T05:20:44Z
updated_at: 2026-12-23T08:13:32Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
---

Move Balloon letters to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T3 · 1 files, 2258 lines
Hits: onBeforeCompile 2, ShaderChunk 14, PMREM or env map 2, PBR materials 3
Shared three modules: none

Watch:
- check each onBeforeCompile patch still finds its chunk text
- check each ShaderChunk name still exists
- PMREM rebuilt (r186, r187): reflections look different

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)

**Breaks on 0.187** (found 2026-12-23): three always makes `vColor` a vec4 now. This toy reads it as a vec3 in a shader patch, so the shader does not compile. Write `vColor.rgb`.
