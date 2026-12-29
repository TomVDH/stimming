---
# stimming-mp0m
title: 'Shared cars: headlamps and brake lamps that light up'
status: completed
type: feature
priority: normal
tags:
    - toy:transit
created_at: 2026-12-24T09:08:01Z
updated_at: 2026-12-24T09:13:14Z
parent: stimming-vr8w
---

Tom, 2026-12-24, to "Do you want me to move the car lamps into shared/cars.js, with its own bean?": "cot ctn", read as "continue".

- [x] `makeCar({ rig: true, lamps })`: headlamps and tail lamps glow; off by default
- [x] Transit hub uses it in place of its own lamps, with the same look
- [x] Robot car park is unchanged
- [x] Test, docs

## Summary of Changes

`makeCar()` in `shared/cars.js` takes `lamps: { value }` with `rig`: the headlamps and the tail lamps glow at that strength, and a per-instance `glow` sets the tail lamps' light. It is off by default, for WebGLRenderer only. Transit hub dropped its own lamp code and uses it. Robot car park and Leaky condo look right in the pane. `tests/cars.test.mjs` tests both cases.
