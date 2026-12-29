---
# stimming-cctd
title: 'Sonder: fill the whole tower with shader-lit 3D apartments'
status: completed
type: spike
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-22T23:00:30Z
updated_at: 2026-12-22T23:20:56Z
---

Tom: Whole tower. Continue PR #212.

- [x] Apply the raster shading path to the whole residential tower.
- [x] Verify floor coverage, random layouts, orbit, parallax and detail eviction.
- [x] Compare native costs, update PR and hand off.

## Summary of Changes

`sonder/gpu/spike-interiors.html?gpu&surface&seed=7` compares the entire tower. A: raster geometry with the near kit. B: original shader. Without the seed the layout randomizes. The separate four-mode trial retains first-person visits. PR #212 includes the steps and all timings.

- All 923 rooms across 70 floors. Match each window to the owner in the room book. Project mesh hits through the curved panes and corner returns in the room frame. Keep equipment, wardrobe, drawer, TV, plant and lamp detail nearby. Distant rooms retain 3D furnishings. Use the same three-band detail cache for both mesh trials.
- The whole tower shares two materials and one room table. Pack piece attributes and skip batches facing away. Free both passes' object allocations on eviction. Four climb-and-return cycles settled at 376.3 MiB tracked total at 2000×1400.
- WebGPU native 2000×1400, median of 15 completed draws after three warmups, forward/reverse. Close 13.5/21.1 vs 98.3/103.3 ms, Medium 22.9/24.8 vs 108.9/115.4, Wide 20.8/20.4 vs 74.6/73.3. Reverse setup repeat: Close 68.5/43.3 vs 173.2/188.4, Medium 50.5/18.9 vs 150/94.5, Wide 14.8/14.5 vs 59.4/59.8. Browser timings varied widely with stalls in both modes.
- First setup: Lite 292.5 MiB; mesh +88.1 MiB and 4387 ms (918 ms build), Shader +1.3 MiB and 3196 ms. Reverse order before resize at 2278×1672: Shader +2.1 MiB and 4656 ms, mesh +87.5 MiB and 1646 ms. Before packing and culling the mesh added 112.8 MiB at 2000×1400.
- Built all detailed rooms with seeds 7 and 980301. WebGPU and WebGL2 A/B, zoom, orbit, climb, views, repeated eviction, 375×812, 812×375, 1280×800 and regular Inside startup checked. Build, syntax and diff passed. 106 tests passed, 8 existing TODOs. No spike diagnostics in the scoped check, 45 unrelated. Existing non-indexed geometry warning only.

NEXT: Tom reviews the whole tower in PR #212. No production change.
