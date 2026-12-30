---
# stimming-xwaz
title: 'Sonder: heavier inertia and automatic swivel framing'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-21T21:27:53Z
updated_at: 2026-12-21T21:31:16Z
parent: stimming-46nv
---

Tom wants slower, heavier camera inertia and smarter left and right framing during rotation.

## Summary of Changes

Increased glide from 0.22 to 0.52 s, spring weight from 0.19 to 0.32 s and reduced hand and release speeds. Drag, keys and coast now frame by direction and angular travel, leaving space ahead with a lens-dependent limit. Dev: Swivel framing.

Native WebGPU QA: at 71 mm the tower centre settled at 25% and 75% on opposite turns, at 250 mm 46% and 54%, at 1200 mm 49% and 51%. Checked reversal, crossing 180 degrees, glide and press to catch. No console errors. 102 tests passed, 8 existing TODOs.
