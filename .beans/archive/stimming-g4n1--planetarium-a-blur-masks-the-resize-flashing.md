---
# stimming-g4n1
title: 'Planetarium: a blur masks the resize flashing'
status: completed
type: bug
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T02:54:27Z
updated_at: 2026-12-14T20:10:24Z
parent: stimming-aenj
---


Tom, 2026-12-07: 'pause/mask out with blur upon resize event'; 'this works for now'.

Each resize rebuilt every render target, so dragging a window flashed. Now the last frame stretches under a 12 px blur and the loop pauses until the size holds 200 ms, then one resize and draw. main.ts ResizeObserver.

- [x] Build; Tom: 'this works for now'
- [x] Committed and pushed
