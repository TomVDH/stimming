---
# stimming-2v04
title: 'Sonder: match doorway light, hallways and window stars in 3D rooms'
status: in-progress
type: task
priority: normal
created_at: 2026-12-28T04:59:49Z
updated_at: 2026-12-28T05:44:19Z
parent: stimming-msj1
---

Tom reports missing doorway spill, hall lighting and stars at the balconies. Shader bench report (stimming-sluc): reuse the existing near room functions in the Sonder hybrid. No shared edits, new effects or production changes.

- [x] Identify the missing room paths in the paired views.
- [x] Restore those paths in the experimental renderer.
- [x] Compare with the reference on both backends.

Tom approved stimming-yk9o. The old hybrid replaced rmRoom, so it lost door spill, assigned the wrong seed to extra halls, used unfinalized door flags and dropped the paper stars. Use the shared function and replace the intersection only.


## Comparison

The hybrid now uses rmRoom for doorways, spill, hallways, figures, fixtures, paper stars and sill emission. The mesh supplies opaque furniture. Mirrors, foliage, clear profiles and the current sill keep their procedural intersections. Both backends pass the 10 cushion probes and the seed 7 door, hall, spill, star, corner and sill checks. 112 Node checks passed, 8 existing TODOs.

- [ ] Resolve the WebGPU brightness difference around the floor 37 lamp. Mean absolute RGB difference is 6.84/255 against a limit of 6, versus 0.26 on WebGL2. The same seed produced different values at the room brightness hash. Keep the reference renderer unchanged.

WebGPU single tower, 1620×1672, mesh vs reference (two medians, ms): 1200 mm 26.9/26.8 vs 70.9/72.6, 250 mm 74.0/78.5 vs 74.3/74.1, 71 mm 79.9/79.2 vs 43.4/43.2. Additional GPU memory over Lite: 70.6 vs 1.3 MiB. No full-city result. No production switch.
