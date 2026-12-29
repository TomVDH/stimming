---
# stimming-q2vn
title: 'Mechelen: take the crossings and the bus look from the shared parts of Transit hub'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-27T21:52:45Z
updated_at: 2026-12-27T22:10:21Z
parent: stimming-oz7v
---

The Brussels session makes general parts out of Mechelen code. Mechelen then holds a copy, and this bean removes it. Nothing may look or move differently.

- [x] `zebras.ts` takes partsOf, makeWalks, lookOut, heed and paintOf from `transit/src/crossings.ts`, once that file is on main (stimming-9vck)
- [x] `scene/buses.ts` takes the look of the buses from `transit/src/scene/buses.ts`. The riders need the matrix of each body, which `busesOf()` does not give yet
- [x] Both Mechelen test files pass, and a look in the pane

## Summary of Changes

Mechelen uses `transit/src/crossings.ts`, `transit/src/scene/buses.ts` and `transit/src/scene/riders.ts`. The seats of the train with two floors moved to `riders.ts`. New for Mechelen: no vehicle stops on a crossing in a queue.
