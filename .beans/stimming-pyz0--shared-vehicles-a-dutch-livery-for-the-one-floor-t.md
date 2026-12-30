---
# stimming-pyz0
title: 'Shared vehicles: a Dutch livery for the one-floor train'
status: completed
type: task
priority: normal
created_at: 2026-12-28T08:36:29Z
updated_at: 2026-12-28T08:41:21Z
parent: stimming-9y5h
---

Rotterdam Centraal in Transit hub asked for it (its chat, 2026-12-28; plan in stimming-9wkx, which records Tom, 2026-12-27: "Yes, real style" for colours in the style of the real trains, with no names or logos).

The one-floor train (`train`: `trainCab`, `trainMid` in `shared/vehicles/train.ts`) takes no livery today. `Livery` in `sizes.ts` is `flemish` or `brussels`; the tram, the buses and the subway train take one.

Waits for Tom's yes for the module, and his pick of the look.

- [x] Tom picks the look: white sides with blue and yellow (Tom, 2026-12-28: "White, blue, yellow")
- [x] `Livery` gets `dutch`; `trainCab` and `trainMid` take it; the default look does not change
- [x] The Vehicles card offers the livery for the train (Livery: Belgian, Dutch)
- [x] A test, and the doc line in `shared/AGENTS.md` (`docs/plans/vehicles.md` names no livery)
- [x] Tell the Rotterdam chat the livery's name

## Summary of Changes

`body("trainCab" or "trainMid", n, { livery: "dutch" })` gives the one-floor train white sides, a blue frame round each group of windows, yellow doors, and no yellow line over the windows. The nose keeps its yellow front and black mask. The blue foot stays. The colours are vertex colours, so there is no new material and no new draw call.

A body with no dutch livery (tram, bus, subway train) keeps its plain colours. The train with no livery, or with another one, is as before.

Checked: the Vehicles card on WebGPU, both liveries, no console error; 24 vehicle tests and 370 other tests that touch the module or the bench pass; the type check of `shared` is clean. Not checked: the train in Transit hub, which its own chat wires.
