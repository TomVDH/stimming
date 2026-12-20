---
# stimming-fmf5
title: 'Shared FX: physical sky for WebGPU (atmosphere-tsl.ts)'
status: in-progress
type: task
created_at: 2026-12-20T07:28:26Z
updated_at: 2026-12-20T07:42:48Z
parent: stimming-nbht
---

Plan: docs/plans/fxlab-scenes.md. Part of stimming-iqo7. Tom picked it, 2026-12-19. Same numbers as atmosphere.js. Tom looks before it lands.

Built on this branch: the parts, and makeSkyBake() for a baked map. The map agrees with skyLight() within 1 percent on average, with the sun at 60, 11 and -3 degrees.
The Sky card does not use it yet.
