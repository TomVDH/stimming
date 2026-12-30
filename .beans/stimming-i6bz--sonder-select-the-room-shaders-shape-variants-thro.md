---
# stimming-i6bz
title: 'Sonder: select the room shader’s shape variants throughout the hybrid'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-28T04:48:36Z
updated_at: 2026-12-28T04:57:42Z
parent: stimming-msj1
---

Follow-up to stimming-1enf. Tom agreed to restore variant selection across the 31 affected families in the experiment. Preserve fixed variants and production.

- [x] Check the seed and room address against the GPU.
- [x] Connect shape selection to the existing profile converter.
- [x] Exercise the library and tower on both backends.

Shader bench report (stimming-sluc): the hybrid needs the seeds from the existing shared rmHash to select profile data. Reuse the room kit directly for a one-time data lookup. No new effect, change to shared code or production shader. Megacity has no Shader bench card.

Probe: rmHash in the room kit on a 64 × 70 grid, owner 12 / floor 0 = 78.0546875. The GPU paths matched each other. A JS float32 sine approximation differed on 1962 of the 4480 seeds. Use the GPU kit once before building the mesh.

## Summary of Changes

The experimental renderer batches profile and sill choices into one GPU lookup at load. It calls the existing rmHash and rmPick and retains each room’s choices for detail rebuilds. Glasses follow bottles and cups follow teapots. Succulents use their positions. Explicit variants keep their shapes. No production or shared code changed.

WebGPU and WebGL2: 4480 checks per backend against GPU seeds and the float32 pick rule, zero differences. All 31 families yielded four kinds across 64 owner addresses. Built the close mesh for all 923 rooms in seed 7 on each backend. Of 5834 eligible room parts, the four choices occurred 1504, 1625, 1374 and 1331 times. 840 rooms used a nonzero shape. Of 779 sills after culling, 397 selected the second arrangement. Both backends gave these counts. These measure selection only.

A/B switching worked on both backends. Checked the sheet and tower. WebGL2 frame checks at 1280x800, 375x812 and 812x375 rendered. Odd dimensions round up one pixel. The existing non-indexed geometry warning remains. 109 Node passes, zero failures, eight existing TODOs. Syntax, menu parse and whitespace passed. The targeted type check still reports dependencies including sheet-items.js and shared/stim.ts. No diagnostics in changed files.

NEXT: Tom reviews the furnished tower at sonder/gpu/spike-interiors.html?gpu&surface&seed=7. Rotations, finishes and the full-city benchmark remain separate.
