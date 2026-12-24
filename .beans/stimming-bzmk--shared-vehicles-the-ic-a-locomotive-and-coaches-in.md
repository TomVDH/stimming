---
# stimming-bzmk
title: 'Shared vehicles: the IC, a locomotive and coaches, in Transit hub'
status: in-progress
type: task
priority: normal
created_at: 2026-12-24T11:46:56Z
updated_at: 2026-12-24T11:48:58Z
parent: stimming-walm
---

Tom, 2026-12-24: "lets redo the trains -- at least 2-4 varieties -- some IC, some IR", "I dont see my different trains". Plan: docs/plans/transit.md, step 4 of the trains.

- [x] The locomotive and the coach in shared/vehicles/
- [ ] The IC on tracks 3 and 5 of Transit hub
- [ ] Tests, fps, docs
- [ ] Tom's look

## State, 2026-12-24

- shared/vehicles/carriage.ts and intercity.ts are written. The type check and the vehicle tests pass.
- Looked at from a distance on the FX lab card Vehicles. The nose, the inside and the bogies need a close look.
- shared/AGENTS.md does not name the two new files yet: the vehicles session has open edits there.
- Transit hub does not use the IC yet. It waits for the commit of its switch to the shared vehicles.
