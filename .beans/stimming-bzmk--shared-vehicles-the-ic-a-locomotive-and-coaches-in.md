---
# stimming-bzmk
title: 'Shared vehicles: the IC, a locomotive and coaches, in Transit hub'
status: in-progress
type: task
priority: normal
created_at: 2026-12-24T11:46:56Z
updated_at: 2026-12-24T18:54:14Z
parent: stimming-walm
---

Tom, 2026-12-24: "lets redo the trains -- at least 2-4 varieties -- some IC, some IR", "I dont see my different trains". Plan: docs/plans/transit.md, step 4 of the trains.

- [x] The locomotive and the coach in shared/vehicles/
- [x] The IC on tracks 3 and 5 of Transit hub
- [x] Tests and docs
- [ ] Fps on a quiet Mac
- [x] Tom's look (Tom, 2026-12-24: "Good, build the HST")

## State, 2026-12-24

- shared/vehicles/carriage.ts and intercity.ts are written. The type check and the vehicle tests pass.
- Looked at close up, and in the whole toy at the platforms, from a local page, since no server ran. 62 draw calls and 760,000 to 790,000 triangles.
