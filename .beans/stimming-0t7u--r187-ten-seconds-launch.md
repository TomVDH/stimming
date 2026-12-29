---
# stimming-0t7u
title: 'r187: Ten seconds (launch)'
status: todo
type: task
priority: normal
tags:
    - strand:r187
    - lane:claude
    - shelf:main
    - tier:t3
    - score:11
    - toy:launch
created_at: 2026-12-08T05:20:45Z
updated_at: 2026-12-23T08:13:32Z
parent: stimming-hnsm
blocked_by:
    - stimming-mk2z
    - stimming-3d02
---

Move Ten seconds to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf main · renderer webgl · now 0.170 · tier T3 · 2 files, 2740 lines
Hits: ShaderChunk 2, EffectComposer passes 21
Shared three modules: flashguard-three.js, rocket.js

Watch:
- check each ShaderChunk name still exists

- [ ] Swap the importmap to the r187 block in docs/standards/code.md
- [ ] Fix what the hits list
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)

**Breaks on 0.187** (found 2026-12-23): the local bloom edits `KERNEL_RADIUS` and `gaussianCoefficients`, which three removed. The toy throws on load. Move it to `bloomPass` in `shared/three-post.ts`, or copy its `roundLayers` step.
