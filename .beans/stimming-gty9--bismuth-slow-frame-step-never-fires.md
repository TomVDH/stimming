---
# stimming-gty9
title: 'bismuth: slow-frame step never fires'
status: in-progress
type: bug
tags:
    - toy:bismuth
created_at: 2026-11-15T07:10:41Z
updated_at: 2026-12-23T07:00:00Z
parent: stimming-3s8z
---

The `rung` ladder is read but never raised, so the slow-frame step never fires. Found by the modularization audit (docs/plans/modularize.md). Fix in this toy's own chat.

## 2026-12-23

`shared/detail.js` now drives `rung`: one step, ratio 1 and a half-size mirror. Rung 1 now caps the ratio on High too.
Checked in cloud Chromium with SwiftShader: the canvas steps from dpr 2 to 1. No real GPU.

- [x] Raise `rung` on slow frames
- [ ] Tom's look
