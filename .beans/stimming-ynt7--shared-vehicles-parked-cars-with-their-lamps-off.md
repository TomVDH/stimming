---
# stimming-ynt7
title: 'Shared vehicles: parked cars with their lamps off'
status: completed
type: task
priority: normal
created_at: 2026-12-27T08:57:28Z
updated_at: 2026-12-27T08:59:47Z
parent: stimming-9y5h
---

Tom, 2026-12-27, in the Vancouver chat: "Yes, lamps off", to the question "May I change the shared cars, so that parked cars have their lamps off?".

- [x] `dark` on `CarState` (`shared/vehicles/index.ts`): the head lamps and tail lamps of that copy are off. Cars without it do not change
- [x] Test and docs
- [x] The parked cars in Vancouver use it

## Summary of Changes

A copy with `dark` gets a glow under 0. The rigged far models then put out the head lamps and the tail lamps. A copy without it, and a geometry with no glow of its own, look as before. The rare close-up car takes no `dark`. `carsOf()` in `transit/src/scene/cars.ts` passes it on. Mechelen's parked cars could use it too.
