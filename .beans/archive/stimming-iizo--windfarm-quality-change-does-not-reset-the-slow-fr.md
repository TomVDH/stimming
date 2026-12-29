---
# stimming-iizo
title: 'windfarm: quality change does not reset the slow-frame step'
status: completed
type: bug
priority: normal
tags:
    - toy:windfarm
created_at: 2026-11-15T07:10:41Z
updated_at: 2026-12-14T20:07:38Z
parent: stimming-3s8z
---


A new quality choice does not reset the slow-frame step: `onQuality` misses it. Found by the modularization audit. Fix in this toy's own chat.

## Summary of Changes

Quality changes now reset the rung, low flag, timing averages and slow-frame counters before resize. They restore bloom, depth of field, streaks and sixteen fog steps. Both inline modules pass Node syntax checks, and npm run check passes with 24 projects and zero errors.
