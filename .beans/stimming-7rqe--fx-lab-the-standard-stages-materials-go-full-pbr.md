---
# stimming-7rqe
title: 'FX lab: the standard stage''s materials go full PBR'
status: in-progress
type: task
priority: normal
created_at: 2026-12-10T18:45:15Z
updated_at: 2026-12-10T19:09:21Z
parent: stimming-rmap
---

Tom, 2026-12-10: "can we get pbr on the scene as well". Procedural, no asset files, all three render paths.

- [x] Normal maps from the existing procedural canvases (brick, plaster, asphalt grain)
- [x] Asphalt: puddle roughness map, wet reflections from the stage's environment
- [x] Car paint in MeshPhysicalMaterial with clearcoat; metals get real metalness
- [x] Spike page 7 of 7; Daytime and Clouds Standard still draw; Own scenes untouched
- [ ] Tom looks

## Build notes (2026-12-10)

normalFrom() turns any stage canvas into a tangent-space normal map (Sobel over luminance). Facades get brick/plaster relief; the asphalt gets a grain normal map plus a puddle roughness map (wet reflections of sky, neon and the lamp); car paint is MeshPhysicalMaterial with clearcoat 0.9; hubs, the lamp post and the drum are properly metallic with the equirect environment.

Verified: spike page 7 of 7 on all three paths, console clean (luminance A 56.8, B 56.0, C 56.8); Daytime Standard deterministic at 9f0e2293 and Clouds at 7e1b97d9 (both changed with the materials, as intended); Own scenes untouched. Awaiting Tom's look in the spike-stage.html tab.

## Wider view and per-asset close-ups (2026-12-10, Tom's feedback)

The stage camera is wider and further back (eye -7, 3, 13, fov 56) so the whole corner reads: both building rows, both cars, the tree, the drum fire. spike-stage.html adds four close-ups: road (grain normals, puddle reflections), car (clearcoat), facade (brick relief), drum (metalness) — a PASS line of their own, so the materials are checkable per asset. All 7 original checks still pass; console clean.
