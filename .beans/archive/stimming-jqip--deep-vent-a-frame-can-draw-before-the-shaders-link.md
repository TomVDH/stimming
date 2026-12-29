---
# stimming-jqip
title: 'Deep vent: a frame can draw before the shaders link'
status: completed
type: bug
priority: normal
tags:
    - toy:deepvent
created_at: 2026-12-07T03:45:50Z
updated_at: 2026-12-14T20:09:27Z
---


Found during the looks pass, 2026-12-06. Tom: 'Yes, fix it'.
setup() sets gl, then awaits linked(); P stays null until the link ends. wake() and frame() check only gl. A visibility change during the link starts a frame; draw() reads P.scene and throws on each frame until the link ends.

- [x] Reproduce: visibility events during the link
- [x] Guard wake() and frame() on P
- [x] Same repro shows no error
- [x] Toy doc Known issues line
- [x] Commit and push

## Summary of Changes

- frame(), wake() and the ResizeObserver draw only when P is set.
- The context-loss handler sets P to null, so no frame draws until setup() links again.
- Repro (rAF shim, visibility events every 20 ms during a 1.5 s link delay): 21 errors before, 0 after; 0 errors after loseContext and restoreContext.
- Toy doc: the race line left Known issues.
