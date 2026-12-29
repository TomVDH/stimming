---
# stimming-cyyz
title: 'Robot car park: fix the faults that the review found'
status: completed
type: bug
priority: normal
tags:
    - toy:carpark
created_at: 2026-12-24T18:48:46Z
updated_at: 2026-12-24T19:10:06Z
parent: stimming-i9j0
---

The review session (Tom, 2026-12-24: "spin off a subession and adversiarally review the logic behind these parkades") proved nine faults in the first five garages. `tests/carpark-review.test.mjs` repeats them.

- [x] Barge: the tanks hold 1500 tonne-metres, so the garage never locks
- [x] Barge: a car that only comes in or only leaves is alone on the ramps
- [x] Tower: with reduced motion no pallet is drawn on another one
- [x] Tower: the empty pallet that you tap takes the car
- [x] Tower: a rush hour always ends
- [x] Screw: no car waits for the other door
- [x] Shaft and Silo: a step of no time starts no lean
- [x] All: a pallet that two taps push out of the line leaves with a new car again
- [x] Tower: an empty pallet pulls at about 1 g, not 2 g; about 230 cars an hour, not 311 (Tom, 2026-12-24: "Slow the Tower")

## Summary of Changes

The faults that the review found are fixed, each with a test. The Tower's slide and lift are 1.4 times slower, as Tom chose.
