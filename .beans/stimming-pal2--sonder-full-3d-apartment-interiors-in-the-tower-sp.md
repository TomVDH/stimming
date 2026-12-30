---
# stimming-pal2
title: 'Sonder: full 3D apartment interiors in the tower spike'
status: completed
type: spike
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-22T08:21:50Z
updated_at: 2026-12-22T08:46:01Z
---

Continuation of stimming-jvet at Tom’s request.

- [x] Make the 70-floor model the default and build out the room geometry, light and surface details.
- [x] Let Tom inspect real depth in the apartments.
- [x] Verify random loads, native comparison and fidelity.
- [x] Try one-bounce colour and soft contact shadows on the real mesh surfaces. Compare the cost with the first 3D pass.

## Summary of Changes

`sonder/gpu/spike-interiors.html` opens inside a furnished room. The 70-floor tower has 923 rooms. Next room and the bracket keys choose lit rooms. Drag to look, scroll or use arrows to move, Escape or a lens to go outside. Matching doors share an opening. Unpaired open entries have a short recess. The preview uses the original layouts, fixtures, turned props and art. It adds window items, fitted cabinets, rounded cushions, trim and cloth, tile and wood textures.

Tom asked about the shader's GI look. `rooms.js` approximates one bounce and contact shade. The model now bakes diffuse light from patches on the walls, floor and ceiling. Four samples across the lamp soften shadows on the shell. Furniture bounds approximate the casters. Shell, upholstery and wood faces store vertex light. Small instanced props retain one level per piece. This keeps depth and occlusion as the eye moves. It does not solve moving lights, glossy reflections or live inhabitants.

WebGPU, 1708×1850 native, `?gpu&seed=7&bench`, same tower and exterior cameras. Median of 15 GPU-completed frames in each direction, ms:

| mm | First furnished model | With bounce | Live shader | Flat bake |
| --- | --- | --- | --- | --- |
| 1200 | 7.2 / 7.4 | 6.0 / 5.8 | 92.6 / 82.2 | 6.0 / 5.4 |
| 250 | 8.8 / 9.2 | 6.8 / 7.2 | 84.4 / 84.8 | 5.6 / 5.6 |
| 71 | 10.1 / 10.5 | 8.4 / 8.1 | 44.5 / 44.5 | 5.5 / 5.8 |

All modes sped up on the second load. No evidence the bake speeds up rendering. The CPU build rose from 806 to 1295 ms. Tracked GPU memory above Lite rose from 136.1 to 201.1 MiB. Final load: common setup 1369 ms / 317.9 MiB, 3D setup through first full-tower frame +1659 ms, shader +2440 ms / 2.1 MiB and flat bake +1100 ms / 54.6 MiB in order. Cache and system load vary. No full city in this test.

QA: confirmed randomized visits 334759 and 932560, keyboard navigation and return to the exterior. In-app WebGPU inspection and native benchmark, WebGL2 smoke check of first furnished model. UI fits 375×812, 812×375 and 1280×800. 102 tests passed, 8 existing TODOs. Syntax clean and zero spike diagnostics in scoped check (45 outside spike).

NEXT: Tom to judge the lit 3D rooms. Consider keeping detailed vertex lighting only around the camera to cut memory.
