---
# stimming-q8yh
title: 'Transit hub: pedestrian routes, boarding at Midi and Mechelen bus waits'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-28T05:20:46Z
updated_at: 2026-12-28T05:34:39Z
parent: stimming-vr8w
---

- [x] Check pedestrian behaviour at Commercial–Broadway (stimming-mviq).
- [x] Align passengers with the doors at the six reachable Brussels stops. Tom: Keep the map.
- [x] Measure and improve long waits leaving Mechelen.
- [x] Verify the simulations and views.

## Summary of Changes

Commercial–Broadway: the drop-off fix is in feature/stimming-mviq for review. Brussels: six stops follow the actual bus doors on both bodies. The two stops on the outer loop keep their mapped positions. Mechelen: accept a bus at rest within 0.5 m of its mark. After 8 s it can leave with 22 m clear.

Five 600 s bus-only runs at 30 Hz (seeds 5, 33, 11, 12, 13): 194 to 198 departures. The 95th percentile of the wait after the scheduled departure fell from 27.2 to 21.0 s. The longest wait fell from 71.2 to 67.2 s. A driver who previously stood 0.19 m short for 338 s now opens the doors.

Transit type check and 239 tests passed. Checked all three views in the pane, with the worktree build for Commercial–Broadway. Only missing favicons in the console.

NEXT: GitHub is unreachable. Push the local commits and open the shared crowd PR when connectivity returns.
