---
# stimming-2v04
title: 'Sonder: match doorway light, hallways and window stars in 3D rooms'
status: completed
type: task
priority: normal
created_at: 2026-12-28T04:59:49Z
updated_at: 2026-12-28T07:12:52Z
parent: stimming-msj1
---

Tom reports missing doorway spill, hall lighting and stars at the balconies. Shader bench report (stimming-sluc): reuse the existing near room functions in the Sonder hybrid. No shared edits, new effects or production changes.

- [x] Identify the missing room paths in the paired views.
- [x] Restore those paths in the experimental renderer.
- [x] Compare with the reference on both backends.

Tom approved stimming-yk9o. The old hybrid replaced rmRoom, so it lost door spill, assigned the wrong seed to extra halls, used unfinalized door flags and dropped the paper stars. Use the shared function and replace the intersection only.


## Comparison

The hybrid now uses rmRoom for doorways, spill, hallways, figures, fixtures, paper stars and sill emission. The mesh supplies opaque furniture. Mirrors, foliage, clear profiles and the current sill keep their procedural intersections. Both backends pass the 10 cushion probes and the seed 7 door, hall, spill, star, corner and sill checks. 112 Node checks passed, 8 existing TODOs.

- [x] Resolve the WebGPU brightness difference around the floor 37 lamp. Mean absolute RGB difference is 6.84/255 against a limit of 6, versus 0.26 on WebGL2. The same seed produced different values at the room brightness hash. Keep the reference renderer unchanged.

WebGPU single tower, 1620×1672, mesh vs reference (two medians, ms): 1200 mm 26.9/26.8 vs 70.9/72.6, 250 mm 74.0/78.5 vs 74.3/74.1, 71 mm 79.9/79.2 vs 43.4/43.2. Additional GPU memory over Lite: 70.6 vs 1.3 MiB. These first measurements covered one tower only. No production switch.

## Summary of Changes

The mesh now identifies WebGPU for the optional shared input (stimming-yk9o). That keeps a nonnegative room seed product separate before the sine. No lamp setting or reference path changed. On seed 7 the floor 37 red living room went from 6.77 to 0.10/255 on WebGPU. WebGL2 kept the original operation and measured 0.13. All 12 regions and all ten cushion centres passed on both backends. The cabinet difference on WebGPU was 3.74 against 4. Targeted types passed. Node: 114 passed, eight existing TODOs, zero failures.

## Full city after the lighting fix

In the QA bench, switch only the 116 residential faces on the main tower, then restore them. Keep the other towers, mirror and post chain. Cull furniture in tower space, record hits before each hybrid draw and wait for GPU completion. For each of the five bench views, alternate original and hybrid in groups of six measured draws after two warmups. Each median covers 24 draws per mode, then reverse the order for the second median. Fixed visit, no scene changes or stored settings. These are short in-app runs, not a sustained device test.

WebGPU Medium at 1188×1261: medians in ms. Extra GPU memory 36.7 MiB. Mean absolute RGB differences over the full-size frames ranged from 0.60 to 0.81/255.

| View | Original | Hybrid |
|---|---|---|
| Tight | 40.3/39.9 | 14.5/14.1 |
| 560 mm | 45.4/45.5 | 17.8/17.6 |
| 250 mm | 59.1/56.6 | 24.6/24.9 |
| 71 mm | 41.7/40.4 | 32.0/30.5 |
| Street | 29.9/29.2 | 21.1/20.2 |

All paired medians agreed within 10% here. Earlier runs were slower on both paths (stimming-cobb). Compare modes within a run, never across runs.

WebGPU High, 1620×1720. Same QA page with the High quality choice held in the page only. Both paths used the same viewport, frame and post. The first High draw resized shared targets, so the memory delta on this pass includes them.

| View | Original | Hybrid |
|---|---|---|
| Tight | 66.5/66.2 | 20.8/22.9 |
| 560 mm | 73.7/73.1 | 26.2/26.8 |
| 250 mm | 95.5/85.5 | 33.2/33.2 |
| 71 mm | 60.5/60.7 | 43.2/43.7 |
| Street | 42.6/41.8 | 27.1/27.2 |

The original 250 mm medians differed by over 10%. All other pairs agreed within 10%. The full-frame mean absolute RGB difference ranged from 0.60 to 0.81/255. The tight view met 33.3 ms here, the wide view missed 16.7 ms.

High wide diagnostic, using a flat opaque material in the QA page to remove window shading. Two medians of 16 GPU-completed draws, four warmups, reverse order. Original 60.4/59.4 ms. Flat residential glass on the main tower 31.8/31.1 ms. Flat residential glass on all four nearby towers 12.7/12.3 ms. Flat glass also closes corner views, so these are estimates. The surrounding windows are a substantial part of the wide cost. All materials restored. Discarded two subsequent timing runs when the view changed. Both restored the original quality setting.

NEXT: Review the shared generator in the PR once GitHub access works. For wide views, measure the neighbours separately before extending the main-tower trial. Tom retains visual sign-off.
