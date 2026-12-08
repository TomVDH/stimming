---
# stimming-3gal
title: 'Spike: one r187 importmap, WebGLRenderer and WebGPURenderer share one core'
status: todo
type: task
priority: critical
tags:
    - lane:claude
    - score:27
    - strand:r187
created_at: 2026-12-08T05:05:34Z
updated_at: 2026-12-08T05:05:34Z
parent: stimming-b8fm
---

One page loads three.module.js and three.webgpu.js at r187; both import one three.core.js. A mesh from shared/cars.js draws in both renderers.

- [ ] Spike page, noindex, outside the shelf
- [ ] One car in both renderers, no console error
- [ ] Write the importmap block for the standard
