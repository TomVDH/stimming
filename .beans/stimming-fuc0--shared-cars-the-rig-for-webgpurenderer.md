---
# stimming-fuc0
title: 'Shared cars: the rig for WebGPURenderer'
status: completed
type: task
created_at: 2026-12-23T20:39:15Z
updated_at: 2026-12-23T20:39:15Z
---

Tom, 2026-12-23: yes to a new `shared/cars-tsl.ts`. The rig in `shared/cars.js` is GLSL, which WebGPURenderer ignores. Robot car park is the first user.

- [x] `shared/cars-tsl.ts`: the wheels roll and the body leans from the same `hub`, `axle` and `ride` attributes, normals and shadows too
- [x] `shared/cars.js` and its users stay the same
- [x] A row in the Files table of `shared/AGENTS.md`

## Summary of Changes

- `rigCar` rolls the wheels and leans the body in TSL.
- `capped` gives the car sides the faces that three.js 0.170 cuts. 0.186 covers a part of each wheel arch without it.
- `shared/cars.js` and Leaky condo did not change.
