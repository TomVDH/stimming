---
# stimming-92ro
title: 'Gas giant dive: prefer WebGPU and check the Film crosshatch'
status: completed
type: bug
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-22T23:11:23Z
updated_at: 2026-12-22T23:21:28Z
parent: stimming-xznd
---

Tom: default to WebGPU. Check dark crosshatching and moiré when Film is on.

- [x] Check backend selection and device loss fallback
- [x] Check Film with the preferred renderer and fallback

## Summary of Changes

Try WebGPU on every browser. Device loss requests WebGL2 for one load. On GL, keep Film blending and the finish without camera shutter. After a quick turn, 0 of 19,200 sampled pixels went dark instead of 19,199. Confirmed WebGPU Film and a simulated fallback followed by a normal reload.
