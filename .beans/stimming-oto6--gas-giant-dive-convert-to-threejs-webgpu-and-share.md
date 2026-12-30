---
# stimming-oto6
title: 'Gas giant dive: convert to Three.js WebGPU and shared wet pane'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-21T19:40:49Z
updated_at: 2026-12-21T19:59:41Z
---

Tom requests Three.js conversion now. Keep existing shader work, use the shared simulated pane on Three.js, verify rendering and fallback.

## Summary of Changes

Three.js WebGPURenderer owns the frame. Replaced direct GPU pipeline and binding code with Three targets, materials and shader nodes. All 22 WGSL outputs build from the same sources. Shared wetglass-tsl runs on that renderer; the slit uses its static gobo bake.

Checked Three r186 with WebGPU, all four zones, far cube swap, RG8 cards, rain, resize, crush and return. Checked ?gl, build, strict Gas Giant types and ten tests. Timing samples vary, no speed claim.
