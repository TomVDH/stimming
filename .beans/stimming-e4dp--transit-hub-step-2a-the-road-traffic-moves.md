---
# stimming-e4dp
title: 'Transit hub: step 2a, the road traffic moves'
status: in-progress
type: task
priority: normal
created_at: 2026-12-23T12:22:56Z
updated_at: 2026-12-23T12:24:49Z
parent: stimming-vr8w
---

Tom, 2026-12-23, on the extra floors: "None, move traffic".

- [x] Pure traffic model in transit/src/traffic.ts, with tests
- [ ] Cars, vans, city buses and bendy buses drive, queue and turn
- [ ] Traffic lights at the junction
- [ ] Idle sleep, hidden tab, reduced motion
- [ ] Checked in the pane
- [ ] Plan and toy doc
- [ ] Tom's look

## Where it stands

`transit/src/traffic.ts` is done and tested: `makeTraffic()` gives `all` and `step(dt)`, and `pose(path, s)` gives a point and a heading. Ten simulated minutes pass with no contact and no red light run. The page still shows the parked vehicles.

Left to do:
- `scene/traffic.ts`: take the parked road vehicles out of the welded mesh; draw one instanced mesh a kind, placed by `pose`. A bendy bus is two bodies, each with its own pose. The grey material's shader needs the instance matrix in `vP`, so that the fade past the block still works.
- Signal posts at the three stop lines (`STOP`), lit by `lamp`.
- Shadows draw once now; moving vehicles need them each frame, or a soft contact shadow.
- `loop.ts`: run while traffic moves; sleep with `shared/slowtv.js`; stop when hidden; stand still under reduced motion.
- Then the pane check, the plan and the toy doc.
