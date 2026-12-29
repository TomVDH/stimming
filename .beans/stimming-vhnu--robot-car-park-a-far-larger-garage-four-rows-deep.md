---
# stimming-vhnu
title: 'Robot car park: a far larger garage, four rows deep'
status: completed
type: task
priority: normal
tags:
    - toy:carpark
created_at: 2026-12-23T11:43:25Z
updated_at: 2026-12-23T12:23:56Z
parent: stimming-i9j0
---

Tom, 2026-12-23: "get a far larger and deeper garage -- up to 4 horizontal roaws"

- [x] The size in bays and floors
- [x] Lamps, haze and columns for any number of rows
- [x] The planner stays fast; frame time checked

Tom, 2026-12-23: "taller and wider pls -- we want far moer"

- [x] Taller and wider too, not only deeper: propose the size with a measured frame time
- [x] Far cars use a simpler model if the triangle count needs it

The planner takes 100 ms at most.

## Summary of Changes

- 10 bays, 8 floors and 4 rows: 292 cars. Far cars use the simple model.
- Measured on screen on WebGPU: 9 ms a frame (median), 18 ms at p90.
