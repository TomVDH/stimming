---
# stimming-z2qg
title: 'Glass lab: grRun calls miss the stick argument'
status: completed
type: bug
priority: normal
tags:
    - toy:glass
created_at: 2026-11-30T19:00:47Z
updated_at: 2026-12-14T20:11:03Z
---


Glass lab's 'Train ride (old)' variant called grRun with 8 arguments. shared/glassrain.js takes 9 since 3c3d409f added stick. The shader failed to compile.

- [x] Pass stick 0.0 (runs freely, the old behaviour) in both calls
- [x] Glass lab loads with no console errors

## Summary of Changes

Both grRun calls in glasslab/index.html pass stick 0.0.
