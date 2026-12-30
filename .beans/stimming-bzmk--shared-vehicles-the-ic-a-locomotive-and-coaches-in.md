---
# stimming-bzmk
title: 'Shared vehicles: the IC, a locomotive and coaches, in Transit hub'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-24T11:46:56Z
updated_at: 2026-12-25T00:55:55Z
parent: stimming-walm
---

Tom, 2026-12-24: "lets redo the trains -- at least 2-4 varieties -- some IC, some IR", "I dont see my different trains". Plan: docs/plans/transit.md, step 4 of the trains.

- [x] The locomotive and the coach in shared/vehicles/
- [x] The IC on tracks 3 and 5 of Transit hub
- [x] Tests and docs
- [x] Fps with the pane in view: 60 in the first view, 2026-12-24
- [x] Tom's look (Tom, 2026-12-24: "Good, build the HST")

## State, 2026-12-24

- shared/vehicles/carriage.ts and intercity.ts are written. The type check and the vehicle tests pass.
- Looked at close up, and in the whole toy at the platforms, from a local page, since no server ran. 62 draw calls and 760,000 to 790,000 triangles.

## Summary of Changes

The IC runs on tracks 3 and 5: a locomotive and two coaches, and a third coach on track 3.
