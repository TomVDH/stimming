---
# stimming-nv68
title: FX lab standard scene, more realism and variety, three.js inline
status: in-progress
type: task
priority: normal
created_at: 2026-12-13T10:56:39Z
updated_at: 2026-12-13T12:26:33Z
parent: stimming-cqs5
---

Tom's pick (2026-12-13): A, three.js inline. No asset files, no new library. Scope: procedural detail in fxlab/stage.js (canvas-built PBR maps, instanced clutter, wet road, contact shade), presets for hour, weather and camera on this one street. buildStage(THREE) stays synchronous for three 0.170 and 0.186.1. Own frames stay bit for bit (fxHash).

- [x] Worktree and setup
- [x] Round 1: the ground (canvas albedo with cracks, patches, worn paint, wheel tracks; puddle roughness; paving slabs and kerb; contact shade; leaves, bollards, manholes, grates)
- [x] Check: spike 8/8 on all three paths; Own fxHash unchanged on 9 cards (Daytime times out headless)
- [ ] Tom approves before main
- [ ] Presets: hour, weather, camera

## Redo: harbour quay (Tom, 2026-12-13)

Tom: "can we significantly redo our default stage in the fx lab"; answer to keep-or-new-place: "harbour quay best". Build nothing until Tom says ok.

Proposed defaults, waiting for Tom's ok:
- Code only, three.js inline through buildStage(THREE, options). Blender later for one hero prop at most.
- WebGPU 0.186.1 first, WebGL fallback; 0.170 keeps working.
- One quay, a camera per card: water edge, street side, open sky.
- Fresh layout; round 1's road and pavement materials return on the quay's street side.
- Water, Ocean and Fog volume can join the stage.

- [x] Tom approves or amends the defaults ("ok")
- [x] Quay layout sketch (top view) for Tom (approved: "GO GO GO")
- [x] Quay step 1: grey blockout (apron, wall, water, pier, boats, tug, breakwater, lighthouse, warehouse, crane, quay clutter)
- [x] Quay step 2: lights and hours (lighthouse beacon, 3 quay lamps, crane warning lights; setHour drives them)
- [x] Quay step 3: materials (rippled water, granite setts, ashlar quay wall with tide line, timber planks, hull antifouling, corrugated warehouse, breakwater rock)
- [x] Quay step 4: cameras A (street; + Three post), B (water; + Smoke), C (open sky); bench.js STAGE_VIEW maps the cards
- [ ] Tom reviews the quay; then push and a draft PR to main on his yes
