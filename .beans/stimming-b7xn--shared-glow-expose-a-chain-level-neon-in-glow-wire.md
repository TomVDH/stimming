---
# stimming-b7xn
title: 'Shared glow: expose a chain level; Neon in Glow wires'
status: completed
type: task
priority: normal
tags:
    - toy:neon
created_at: 2026-12-14T09:32:59Z
updated_at: 2026-12-14T09:36:21Z
parent: stimming-gv81
---

Tom, 2026-12-14: 'Yes, switch' (Neon adopts shared/glow.js bloom in place of its own pyramid).
Neon's wall light reads the first downsample (near halo), so bloomChain gains mip(i), an additive accessor.
devrows.js DEV_WIRES.glow gains a Neon entry.

- [x] glow.js: mip(i) returns one level of the last render
- [x] devrows.js: Neon glow call
- [x] Neon uses bloomChain; its own pyramid goes

## Summary of Changes

bloomChain gains mip(i). DEV_WIRES.glow gains Neon (threshold 0, cap 64, 6 levels, falloff 0.2). Neon drops its dual-filter pyramid: the chain gives the wide glow, mip(0) the near halo. Cover now reads the sharp emission alpha. A 0.68 scale keeps the wall light level. Not checked on screen: the pane was closed at Tom's request.
