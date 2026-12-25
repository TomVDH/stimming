---
# stimming-1jlw
title: 'Transit hub: the lamps'' light shows square steps at night'
status: todo
type: bug
created_at: 2026-12-25T08:44:18Z
updated_at: 2026-12-25T08:44:18Z
parent: stimming-vr8w
---

The grid of the lamps' light (soft.ts) reads as 1.5 m blocks. three.js 0.170 drops the options of WebGL3DRenderTarget, so the grid runs in 8 bits with no smoothing.

- [ ] Smooth it: set the filters on the texture. The brightness stays (checked in the pane, 2026-12-25)
- [ ] Look at 16-bit floats apart: they lift the clamp at 1 and the loss of a lean below 0, so the night look changes
- [ ] Tom's yes, then his look
