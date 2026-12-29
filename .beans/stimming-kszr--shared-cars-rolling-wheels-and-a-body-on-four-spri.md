---
# stimming-kszr
title: 'Shared cars: rolling wheels and a body on four springs; Robot car park uses them'
status: completed
type: task
priority: normal
tags:
    - toy:carpark
created_at: 2026-12-23T11:39:15Z
updated_at: 2026-12-23T11:55:06Z
parent: stimming-i9j0
---

Tom, 2026-12-23: "are these cars from the shared cars module? pls give them elementary suspension physics"

- [x] `shared/carsprings.js`: a body on four corner springs with dampers (pure, tested)
- [x] `makeCar({ rig: true })`: the wheels roll and the body leans in the vertex shader; without `rig` a car is as before
- [x] Robot car park: the cars lean on the street and on the moving pallets; its own wheel code goes

Tom, 2026-12-23: "dont actually make them physics as much as they are aniatiosn that are baked", then "allow for a physics mode too -- but i think bakin the anims should be possible"

- [x] The lean is baked: one kept track for each move and car kind
- [x] Physics is a mode in Settings
- [x] Stored settings and Dev values now apply at boot; before, a reload lost them

## Summary of Changes

Cars have rolling wheels and a body on four springs, from `shared/cars.js` and the new `shared/carsprings.js`. Robot car park plays baked leans by default and has a Physics mode. Headlight sums skip the pixels that the beams do not reach. Frame time is not measured for this change: the test pane was hidden.
