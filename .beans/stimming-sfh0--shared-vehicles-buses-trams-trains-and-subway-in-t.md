---
# stimming-sfh0
title: 'Shared vehicles: buses, trams, trains and subway in the module'
status: completed
type: task
priority: normal
created_at: 2026-12-24T11:08:15Z
updated_at: 2026-12-24T11:48:28Z
parent: stimming-9y5h
---

Plan: docs/plans/vehicles.md, step 2.

- [x] The sizes, the kit and the models stand in shared/vehicles/
- [x] Transit hub calls the module; its own copies are gone
- [x] Same look, no more draw calls or triangles
- [x] FX lab card, Dev rows, tests

## Summary of Changes

The bus, tram, train and subway models, their kit and all sizes stand in shared/vehicles/. Transit hub calls makeVehicles and adds only its fade and its cut.
Proof: every body has the same points; the opening view has the same pixels; 83 draw calls before and after.
Not compared by pixels: the close and underground views.
