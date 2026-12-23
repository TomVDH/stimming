---
# stimming-s1cz
title: 'r187: Observatory (observatory)'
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
    - stimming-3d02
    - stimming-mk2z
---

Move Observatory to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf lab · renderer webgl · now 0.170 · tier T3 · 54 files, 15004 lines
Hits: onBeforeCompile 8, ShaderChunk 41, RoomEnvironment 6, PMREM or env map 11, PBR materials 36, EffectComposer passes 12, ambient, hemisphere or probe light 9
Shared three modules: flashguard-three.js, three-post.js

Watch:
- check each onBeforeCompile patch still finds its chunk text
- check each ShaderChunk name still exists
- RoomEnvironment moved inside its scene (r183): environment light looks different
- PMREM rebuilt (r186, r187): reflections look different
- ambient and hemisphere light behave the same until r188

- [x] Swap the importmap to the r187 block in docs/standards/code.md
- [x] Fix what the hits list (checked in code, not yet in a browser)
- [ ] No console error, no three.js deprecation warning
- [ ] High and Standard quality, reduced motion, 1280 x 800, 375 x 812, 812 x 375
- [ ] Tom looks (batch of five)
- [ ] Commit: Three r187: <Toy> (bean)
