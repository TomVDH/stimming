---
# stimming-ecb1
title: 'Sonder: profile WebGPU passes and target the measured bottleneck'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-21T19:15:09Z
updated_at: 2026-12-21T19:24:24Z
parent: stimming-46nv
---

stimming-guov: Measure fixed views, isolate room shading and post, verify the leading optimization.

## Summary of Changes

Isolated room, far city, bokeh, bloom and AA draws. Near room shading dominates. Draw opaque room faces after solid geometry. No extra pass. Tested native WebGPU at 1574x952, 4x scene MSAA, tower 0. Two stable alternating runs of 12 pairs per lens after discarding noisy runs: tight 63-64 to 43 ms, medium 89 to 70-71 ms, wide 88-89 to 68-70 ms. Frozen RGB comparison: identical tight, within one code medium, 5 pixels over one code wide. 102 tests passed, 8 TODO, no console errors.

NEXT: profile the full room shader by room use before a change to the shared module.
