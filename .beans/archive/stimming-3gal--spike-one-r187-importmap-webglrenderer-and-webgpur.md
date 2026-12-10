---
# stimming-3gal
title: 'Spike: one r187 importmap, WebGLRenderer and WebGPURenderer share one core'
status: completed
type: task
priority: critical
tags:
    - lane:claude
    - score:27
    - strand:r187
created_at: 2026-12-08T05:05:34Z
updated_at: 2026-12-08T05:18:47Z
parent: stimming-b8fm
---

One page loads three.module.js and three.webgpu.js at r187; both import one three.core.js. A mesh from shared/cars.js draws in both renderers.

- [x] Spike page, noindex, outside the shelf
- [x] One car in both renderers, no console error
- [x] Write the importmap block for the standard

## Summary of Changes

fxlab/spike-r187.html (feature/stimming-b8fm): three.module and three.webgpu at r187 share one three.core; a shared/cars.js sedan built with three draws in WebGLRenderer and WebGPURenderer (WebGPU backend) unchanged, with a TSL node material on the WebGPU side; 8 of 8 checks pass. Finding: the r187 WebGPU build imports ./three.tsl.js by URL; without a remap line TSL loads twice (proved with the line removed). The standard block carries both remaps. cars.js needs no namespace change.
