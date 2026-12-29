---
# stimming-76rv
title: 'Transit hub: step 5, the real buses'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-23T21:16:18Z
updated_at: 2026-12-23T23:09:23Z
parent: stimming-vr8w
---

Tom, 2026-12-23: "Build the buses". The city bus (12 m) and the bendy bus (18 m) replace the grey boxes.

- [x] City bus at true size: three doors, wheels, inside
- [x] Bendy bus: two bodies, bellows, three axles, four doors
- [x] Doors open at the stop, people use the real doors
- [x] Checked in the pane from all sides
- [x] Tests, plan, toy doc
- [x] Tom's look (2026-12-23: "Good, build the tram")

## Summary of Changes

The city bus (12 m, three doors) and the bendy bus (18 m, four doors) have real models in `transit/src/scene/bus.ts`, with seats, a driver, riders and doors that swing in at the stop. `hull.ts` holds the body shape that they share with the subway.
