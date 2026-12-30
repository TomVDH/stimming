---
# stimming-z5ac
title: 'Gas giant dive: full WebGPU renderer and WebGL2 fallback'
status: completed
type: feature
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-20T20:29:17Z
updated_at: 2026-12-20T20:42:20Z
---

Tom wants the complete port as on Star Chart, with Albedo-quality cloud definition.

- [x] Trace the entire frame, all bakes and controls
- [ ] Port the passes and keep the fallback
- [ ] Check WebGPU and WebGL2 in the pane through crush depth
- [x] Build, document and hand off

Albedo runs shared/clouddeck.ts. The new lab scene runs shared/clouddeck-tsl.ts, with directional history reprojection and independent jitter (18e2332cf). Gas Giant uses shared/clouds.js phase, its own density and four zones, per-frame jitter and a flat screen history. The port needs 3D and array textures, MRT cube strips, temporal resolve, bloom, cabin, grade and controls.

Native WebGPU uses 17 offline WGSL passes from the same shader sources as GL. Browser checks covered four zones, cube swap, RG8 cards, crush and return, with no errors in normal use. WebGPU did not consistently beat GL in synchronised samples, especially approaching the deck. Keep the performance bean open for hardware runs. Built and type-checked the toy.
