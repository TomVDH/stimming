---
# stimming-dg2d
title: 'NVG tube: one return per shader function for D3D'
status: completed
type: bug
priority: normal
tags:
    - toy:nvg
created_at: 2026-12-13T21:41:59Z
updated_at: 2026-12-14T20:13:50Z
---


nvg/tube.js sigAt, mcp and poisson returned early. ANGLE on Direct3D11 warned 'potentially uninitialized variable' (X4000) on nvg, Railgun sight lab and Railgun. Fix from claude/railgun-qc-7d47df (Tom, 2026-12-13: port the tube.js fix only, not the warm-up frame).

- [x] Apply the one-return rewrite to nvg/tube.js
- [x] Check nvg, degauss, lab/railgun-sight, railgun on Edge ANGLE D3D11: no shader warnings (main had three)

## Summary of Changes

sigAt, mcp and poisson in nvg/tube.js now keep one return each. Same maths.
