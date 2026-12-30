---
# stimming-3vjf
title: 'bread: slow-frame step never fires'
status: in-progress
type: bug
tags:
    - toy:bread
created_at: 2026-11-15T07:10:41Z
updated_at: 2026-12-23T07:00:00Z
parent: stimming-3s8z
---

The `rung` ladder is read but never raised, so the slow-frame step never fires. Found by the modularization audit (docs/plans/modularize.md). Fix in this toy's own chat.

## 2026-12-23

`shared/detail.js` now drives `rung`: two steps, 2 s apart. Rung 1 lowers the pixel ratio; rung 2 halves the bloom and the mirror.
Checked in cloud Chromium with SwiftShader: both rungs fire. No real GPU.
Found, not changed: the composer gets an explicit render target, so it renders at pixel ratio 1. Rung 1 reaches only the output canvas and the mirror.

- [x] Raise `rung` on slow frames
- [ ] Tom's look
