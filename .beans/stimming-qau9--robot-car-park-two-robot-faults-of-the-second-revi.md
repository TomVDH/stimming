---
# stimming-qau9
title: 'Robot car park: two robot faults of the second review'
status: completed
type: bug
priority: normal
tags:
    - toy:carpark
created_at: 2026-12-25T01:26:23Z
updated_at: 2026-12-25T01:27:30Z
parent: stimming-i9j0
---

The second review (Tom, 2026-12-24: "Apply both fixes") attacked the seven garages after the first five, and proved two faults.

- [x] Robot valet field: a robot called to a car on its own cell does not jump on its next trip
- [x] Robot valet field and Under the library: with reduced motion no robot is drawn on another one
- [x] A test for each

## Summary of Changes

- `field/run.ts`: a robot with no way to go keeps the cell where it stands. It kept its charger before, so its next trip started there.
- `field/run.ts`, `library/run.ts`: with reduced motion a robot steps from cell to cell. It stood at the start of its run before, in the way of the next robot.
- `tests/carpark-review.test.mjs` shows both faults.
