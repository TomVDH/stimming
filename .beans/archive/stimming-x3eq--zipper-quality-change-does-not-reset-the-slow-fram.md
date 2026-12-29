---
# stimming-x3eq
title: 'zipper: quality change does not reset the slow-frame step'
status: completed
type: bug
priority: normal
tags:
    - toy:zipper
created_at: 2026-11-15T07:10:41Z
updated_at: 2026-12-14T20:09:28Z
parent: stimming-3s8z
---


A new quality choice does not reset the slow-frame step: `onQuality` misses it. Found by the modularization audit. Fix in this toy's own chat.

## Summary of Changes

Imported `onQuality` from the shared shell. Quality changes now clear `lowDpr` and `slow`, then rerun `layout()` to restore the toy's normal pixel-ratio cap.
