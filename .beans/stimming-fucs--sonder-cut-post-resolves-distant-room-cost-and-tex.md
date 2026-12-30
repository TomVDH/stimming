---
# stimming-fucs
title: 'Sonder: cut post resolves, distant room cost and texture updates'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-21T18:47:50Z
updated_at: 2026-12-21T18:56:26Z
parent: stimming-msj1
---

Follow-up to stimming-guov and stimming-v5s3.
- [x] Single scene resolve with 4x MSAA
- [x] Reduce work for small rooms and startup
- [x] Skip redundant figure and TV texture work
- [x] Check performance and fidelity

## Summary of Changes
WebGL: resolves 7 to 1, delayed reflections until all towers are built, lightweight neighbour rooms over 24 cm/px with hysteresis, slower distant animation and changed TV frames only. 100 tests passed, 8 TODO. WebGPU primary tracked in stimming-01c0.
