---
# stimming-7mvt
title: 'Morpher: keep the cursor visible over the liquid'
status: completed
type: bug
priority: normal
tags:
    - toy:morpher
created_at: 2026-12-20T21:03:45Z
updated_at: 2026-12-20T21:04:21Z
---

Tom reports the cursor disappears in Morpher and other toys. Check cursor handling and fix Morpher.

## Summary of Changes
Replaced cursor:none on the live Morpher stage with default. Checked default, crosshair, default across Draw and Cancel with system fallback. Bubbles, Contour, Deepvent and Flock have similar CSS; ShadyOS hides it in JS.
