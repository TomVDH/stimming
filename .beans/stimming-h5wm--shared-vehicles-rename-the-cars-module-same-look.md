---
# stimming-h5wm
title: 'Shared vehicles: rename the cars module, same look'
status: completed
type: task
priority: normal
created_at: 2026-12-24T11:08:15Z
updated_at: 2026-12-24T11:25:47Z
parent: stimming-9y5h
---

Plan: docs/plans/vehicles.md, step 1.

- [x] shared/cars.js, cars-tsl.ts and carsprings.js move to shared/vehicles/
- [x] Leaky condo, Robot car park, Transit hub, City lab, the r187 spike and the tests use the new paths
- [x] The old files are gone; docs are true
- [x] Same look in each user

## Summary of Changes

The cars, their WebGPU rig and their springs are in shared/vehicles/ (car.ts, rig-tsl.ts, springs.ts). Transit hub's carkit files are gone. Every part of every kind, near and far, has the same points, materials and shaders as before. All five users load and draw their cars.
