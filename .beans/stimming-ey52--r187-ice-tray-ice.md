---
# stimming-ey52
title: 'r187: Ice tray (ice)'
status: todo
type: task
priority: low
tags:
    - strand:r187
    - lane:claude
    - shelf:slate
    - tier:t3
    - score:10
    - toy:ice
created_at: 2026-12-08T05:20:48Z
updated_at: 2026-12-23T08:13:32Z
parent: stimming-dkf8
blocked_by:
    - stimming-mk2z
    - stimming-3d02
---

Move Ice tray to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgl · now 0.170 · tier T3 · 2 files, 1293 lines
Hits: onBeforeCompile 1, ShaderChunk 14, PCFSoftShadowMap 1, RoomEnvironment 3, PMREM or env map 3, PBR materials 3, EffectComposer passes 12
Shared three modules: flashguard-three.js

Watch:
- check each onBeforeCompile patch still finds its chunk text
- check each ShaderChunk name still exists
- PCFSoftShadowMap becomes PCFShadowMap
- RoomEnvironment moved inside its scene (r183): environment light looks different
- PMREM rebuilt (r186, r187): reflections look different

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)

**Breaks on 0.187** (found 2026-12-23): the local bloom edits `KERNEL_RADIUS` and `gaussianCoefficients`, which three removed. The toy throws on load. Move it to `bloomPass` in `shared/three-post.ts`, or copy its `roundLayers` step.
