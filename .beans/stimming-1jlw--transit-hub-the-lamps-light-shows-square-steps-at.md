---
# stimming-1jlw
title: 'Transit hub: the lamps'' light shows square steps at night'
status: completed
type: bug
priority: normal
tags:
    - toy:transit
created_at: 2026-12-25T08:44:18Z
updated_at: 2026-12-25T08:51:09Z
parent: stimming-vr8w
---

The grid of the lamps' light (soft.ts) reads as 1.5 m blocks. three.js 0.170 drops the options of WebGL3DRenderTarget, so the grid runs in 8 bits with no smoothing.

- [x] Smooth it: set the filters on the texture. The brightness stays (checked in the pane, 2026-12-25)
- Left out: 16-bit floats. they lift the clamp at 1 and the loss of a lean below 0, so the night look changes
- [x] Tom's yes (2026-12-25: "Fix the night light")
- [x] Tom's look (2026-12-25: "Good, trains keep left")

Mean brightness in 15 views, day to night, GI on and off: within 0.3 % of before.

## Summary of Changes

The grid of the lamps' light blends its cells: soft.ts sets the filters on the texture itself.
