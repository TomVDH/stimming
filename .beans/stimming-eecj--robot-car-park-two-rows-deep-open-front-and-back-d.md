---
# stimming-eecj
title: 'Robot car park: two rows deep, open front and back, drag to turn'
status: completed
type: task
priority: normal
tags:
    - toy:carpark
created_at: 2026-12-23T11:14:41Z
updated_at: 2026-12-23T11:25:05Z
parent: stimming-i9j0
---

Tom, 2026-12-23: "can we have multiple rows in y to add also x -- we want two dimensions", then he picked "Two rows, drag to turn".

- [x] Planner: a slot grid of bays, floors and rows; a pallet can also cross between the rows
- [x] Scene: two rows of cars, open front and back
- [x] Lamps and haze for both rows
- [x] Drag turns the tower
- [x] Draw work cut, so the frame time stays near today's

## Summary of Changes

52 cars in two rows, open front and back. A new planner brings the nearest gaps to the car, about 1 ms a plan. A drag, the arrow keys and Home turn the tower. The cars are instanced: 198 draw calls, from 691.
