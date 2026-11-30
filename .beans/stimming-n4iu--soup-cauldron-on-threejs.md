---
# stimming-n4iu
title: Soup cauldron on three.js
status: in-progress
type: feature
priority: normal
created_at: 2026-11-30T01:58:11Z
updated_at: 2026-11-30T02:39:45Z
---

Rebuild the Soup cauldron on three.js 0.186.1 per docs/plans/cauldron-three.md (Tom approved 2026-11-29): it no longer loads on Windows, and Tom wants it scalable, modular and on every platform.

## Plan 1: docs/plans/cauldron-three-base.md
- [x] Task 1: reference stills of every kind, raw and cooked, and the pot
- [x] Task 2: the TypeScript toy and next.html
- [x] Task 3: stage maths with tests
- [x] Task 4: renderer, camera and loop
- [x] Task 5: room, pot and still soup (Tom: good, 2026-11-29)
- [x] Task 6: Windows check, base (Tom: Chromium loads; Zen froze on WebGPU, loads on WebGL2, now its default)
- [ ] Task 7: the fire (Tom judges) (built 2026-11-29: solver and flame volume on WebGPU and WebGL2; waiting for Tom)
- [ ] Task 8: Windows check, fire; docs
