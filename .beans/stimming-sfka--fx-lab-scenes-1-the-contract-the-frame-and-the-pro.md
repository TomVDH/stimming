---
# stimming-sfka
title: 'FX lab scenes 1: the contract, the frame and the proof'
status: completed
type: task
created_at: 2026-12-20T07:28:22Z
updated_at: 2026-12-20T07:28:22Z
parent: stimming-nbht
---

Plan: docs/plans/fxlab-scenes.md.

- [x] types.ts, shoot.ts, camera.ts, index.ts, spike.html in fxlab/scenes/
- [x] film-gl.js reads the frame of three's WebGL2 backend on a shared context
- [x] Tests: the contract's fields

## Summary of Changes

One contract, one camera, one frame and a trial page.
film-gl.js reads the WebGL2 frame on the shared context, with depth and 4x anti-aliasing, with no GL error.
Two traps: a multisampled depth texture must be 24-bit, and `shoot.reset()` must follow every raw GL pass.
