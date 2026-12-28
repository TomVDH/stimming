---
# stimming-cobb
title: 'Sonder: cut the hybrid tower cost while keeping the furnished views'
status: completed
type: task
priority: normal
created_at: 2026-12-28T06:28:49Z
updated_at: 2026-12-28T06:56:58Z
parent: stimming-msj1
---

Tom asks why the hybrid is so heavy and wants it faster. Shader bench report (stimming-sluc): profile and optimize the Sonder trial adapter on the approved mesh branch only. Preserve production and lighting.

- [x] Isolate rendering costs at fixed resolution.
- [x] Reduce redundant GPU work.
- [x] Compare timings, memory and light checks on both backends.

## Summary of Changes

Corner rooms repeatedly shaded the same pixel on walls, furniture and exit panes. At 250 mm, hiding corners took one run from 250 to 58 ms. Record the closest visible opaque furniture once, then let the original room function shade the glass. The hit key uses integer division to preserve contact zero. Coarse and detailed geometry share profile angles. No production switch.

Seed 7, 923 rooms, 1620×1672. Two GPU-completed medians per lens in ms. The paired run loaded the previous hybrid (a7903903b) alongside the new one. Three warmups then 12 frames per mode, then reverse order. The separate Measure runs use 15 frames per mode in both orders. Times vary with load. Compare within a run only.

| Run | 1200 mm | 250 mm | 71 mm |
|---|---|---|---|
| WebGPU paired, previous | 82.0/82.2 | 238.0/239.9 | 193.7/196.6 |
| WebGPU paired, new | 72.6/70.6 | 76.0/93.9 | 69.8/68.6 |
| WebGPU paired, original | 153.4/145.3 | 162.9/162.5 | 127.1/121.4 |
| WebGPU Measure, new | 44.9/43.7 | 54.8/54.2 | 39.8/38.4 |
| WebGPU Measure, original | 116.5/117.3 | 181.2/127.5 | 76.4/74.4 |
| WebGL2 Measure, new | 155.0/183.6 | 224.2/184.2 | 146.7/86.5 |
| WebGL2 Measure, original | 238.8/238.4 | 374.4/320.8 | 128.0/125.6 |

Extra GPU memory over Lite at startup: WebGPU 37.1 MiB (previously 70.6), WebGL2 34.6 MiB, original 1.3 on either. WebGL2 wide is inconclusive. All ten cushion checks passed per backend. The 12 light regions passed on WebGL2. WebGPU passed 11 with the red room still open in stimming-2v04. 113 Node checks passed with 8 existing TODOs. Checked resize at 1280×800, 375×812 and 812×375.

Full city: in-memory trial in the QA page at ?gpu&bench&qa&tower=0, WebGPU Medium 1188×1261. Only tower zero used surfaceTrial, with local camera culling, record before draw, and the other towers and post unchanged. Added 36.7 MiB. runBench medians in ms:

| View | Original | Hybrid |
|---|---|---|
| Tight | 72.1/75.3 | 37.2/38.4 |
| 560 mm | 83.7/84.1 | 41.6/29.5 |
| 250 mm | 105.6/99.5 | 50.0/38.2 |
| 71 mm | 77.5/80.9 | 64.4/63.2 |
| Street | 60.9/62.6 | 46.5/42.0 |

The middle two zooms failed the repeatability check. A shorter interleaved run improved all five views too. Mean absolute RGB differences on half-size frames ranged from 0.38 to 0.59/255. This is one device and one visit. The wide view remains above 33.3 ms.

NEXT: Check the WebGPU room brightness, then review the feature branch before any production decision.
