---
# stimming-q2vn
title: 'Mechelen: take the crossings and the bus look from the shared parts of Transit hub'
status: todo
type: task
created_at: 2026-12-27T21:52:45Z
updated_at: 2026-12-27T21:52:45Z
parent: stimming-oz7v
---

The Brussels session makes general parts out of Mechelen code. Mechelen then holds a copy, and this bean removes it. Nothing may look or move differently.

- [ ] `zebras.ts` takes partsOf, makeWalks, lookOut, heed and paintOf from `transit/src/crossings.ts`, once that file is on main (stimming-9vck)
- [ ] `scene/buses.ts` takes the look of the buses from `transit/src/scene/buses.ts`. The riders need the matrix of each body, which `busesOf()` does not give yet
- [ ] Both Mechelen test files pass, and a look in the pane
