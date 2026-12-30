---
# stimming-i9j0
title: 'Robot car park: MVP in Slate'
status: in-progress
type: feature
priority: normal
tags:
    - toy:carpark
created_at: 2026-12-07T01:32:13Z
updated_at: 2026-12-23T09:25:52Z
parent: stimming-p0bu
---

Idea 381, group E. Stack type: Scene (three.js 0.170, TypeScript in carpark/src/). Plan: docs/plans/carpark.md.

A cutaway lift-and-slide parking tower, 6 bays by 5 floors. Tap a car; the floors under it slide, its pallet lowers, it drives out of the exit bay. A new car comes in.

## Steps
- [x] 1. Scaffold and the puzzle: grey blocks, the working lift-and-slide (Tom's verdict open)
- [x] 2. The cars from shared/cars.js (Tom, 2026-12-23: go on to the steel)
- [x] 3. The tower, one part at a time
  - [x] Steel columns, beams, bracing and rails (Tom, 2026-12-23: go on to the chains)
  - [x] Lift chains, in step with each lift (Tom, 2026-12-23: go on to the pallets)
  - [x] Pallets, with arms that slide out to the chains (Tom, 2026-12-23: go on to the concrete)
  - [x] Concrete floor, walls, roof and street slabs (Tom, 2026-12-23: go on to the exit door)
  - [x] Exit door, a roller shutter (Tom, 2026-12-23: turn the camera to -32 so that it shows)
- [x] 4. The light, one part at a time
  - [x] Night and the strip lamps, one a bay on each floor (Tom, 2026-12-23: go on to the beacon)
  - [x] Beacon on the exit door, turns while the tower moves (Tom, 2026-12-23: go on to the haze)
  - [x] Light haze on the shared rushing fog; it shows the lamps and the beam (Tom's verdict open)
  - [x] At the start of a shuffle the lamps go off and only the chosen car's box stays lit (Tom, 2026-12-23)
- [x] The wheels roll as a car drives out (Tom, 2026-12-23)
- [x] 5. Hardening
- [ ] 6. Toy doc and Slate tile (tile on its own bean)
