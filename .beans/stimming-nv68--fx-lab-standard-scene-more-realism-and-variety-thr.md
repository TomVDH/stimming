---
# stimming-nv68
title: FX lab standard scene, more realism and variety, three.js inline
status: in-progress
type: task
priority: normal
created_at: 2026-12-13T10:56:39Z
updated_at: 2026-12-13T11:43:10Z
parent: stimming-cqs5
---

Tom's pick (2026-12-13): A, three.js inline. No asset files, no new library. Scope: procedural detail in fxlab/stage.js (canvas-built PBR maps, instanced clutter, wet road, contact shade), presets for hour, weather and camera on this one street. buildStage(THREE) stays synchronous for three 0.170 and 0.186.1. Own frames stay bit for bit (fxHash).

- [x] Worktree and setup
- [x] Round 1: the ground (canvas albedo with cracks, patches, worn paint, wheel tracks; puddle roughness; paving slabs and kerb; contact shade; leaves, bollards, manholes, grates)
- [x] Check: spike 8/8 on all three paths; Own fxHash unchanged on 9 cards (Daytime times out headless)
- [ ] Tom approves before main
- [ ] Presets: hour, weather, camera
