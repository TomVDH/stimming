---
# stimming-5swc
title: 'Pencil sharpener: the shared slow-frame watch'
status: in-progress
type: task
priority: normal
tags:
    - toy:sharpener
created_at: 2026-12-24T09:15:31Z
updated_at: 2026-12-24T09:16:37Z
---

The toy keeps its own slow-frame watch in sharpener/src/view.ts. shared/detail.js is the shared one. Tom picked this step on 2026-12-24. No change to the look; shared/ is not edited.

- [x] view.ts uses detail() for the watch and the pixel ratio
- [ ] The shadow map still halves on the rung, and returns on a new quality choice
- [x] Same canvas size on High and Standard as before
- [x] Toy doc

## Notes, 2026-12-24

In-app pane, 1280 x 800, High: canvas 2528 x 1568; after slow frames 1502 x 931, as before the swap, and the shadow draws. Not run: the return of the shadow map on a new quality choice (it would change the site-wide setting).
