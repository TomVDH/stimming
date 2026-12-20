---
# stimming-zh8q
title: 'Dépanneur: the snow vibrates and wobbles'
status: in-progress
type: bug
created_at: 2026-12-19T22:14:04Z
updated_at: 2026-12-19T22:14:04Z
parent: stimming-sayr
---

Tom, 2026-12-19: "the snow layer vibrates and wobbles around giving a very unsettling appearance"

## Cause

1. The shader moves the snow mesh. three takes a vertex's last place from the mesh before that move, so the smoothing read false motion.
2. The falling snow was drawn with the camera that the smoothing shifts by a part of a pixel each frame, and got no smoothing itself.
3. The settling snow rose in one step every 32 frames.

## Checklist

- [x] Measure each part on a still scene
- [x] Give the snow meshes their true last position
- [x] Give the falling snow a camera that stands still
- [x] Let the settling snow rise evenly between updates
- [x] A test that keeps moved vertices right
- [x] Docs, full suite
- [ ] Tom sees it still
