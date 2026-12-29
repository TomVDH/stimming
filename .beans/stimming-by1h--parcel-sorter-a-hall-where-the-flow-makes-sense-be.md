---
# stimming-by1h
title: 'Parcel sorter: a hall where the flow makes sense'
status: completed
type: task
priority: normal
tags:
    - toy:sorter
created_at: 2026-12-23T09:21:52Z
updated_at: 2026-12-24T09:23:22Z
parent: stimming-e74b
---

Tom, 2026-12-23: 'get started on parcel sorter -- go fucking ham and ensure all maekse ense'. Review answers in stimming-e74b: semi-realistic PBR, real conveyor network, a closed animated delivery van, routing codes.

Tom's picks, 2026-12-23: full real flow; vans at outbound docks (inbound stays simple); pits become real drops onto a takeaway belt; routing codes plus one small muted colour band.

The new hall builds in sorter/src/hub/ and opens with ?flow. The old hall stays the default until Tom says to switch. three.js stays 0.170 WebGL (the r187 bump is stimming-vu11).

Chain: inbound docks and booms, collectors, incline, transfer, scan and induction, loop sorters with one box per carrier, chutes, roll cages and tuggers, real drops, van lane.

- [x] 1 Flow model: hub/flow.ts and tests/sorter-hub.test.mjs
- [x] 2 Blockout behind ?flow: the whole chain moves, plain grey (built 2026-12-23; Tom's verdict is open)
- [x] 3 Inbound docks: doors, trailer backs, booms, collectors, inclines (built 2026-12-23; Tom's verdict is open)
- [x] 4 Scan tunnels and induction; carriers with cross belts (built 2026-12-23; Tom's verdict is open)
- [x] 5 Chutes, cages that fill, tuggers (built 2026-12-23; Tom's verdict is open)
- [x] 6 Real drops: floor openings, trench, takeaway belt (built 2026-12-23; Tom's verdict is open)
- [x] 7 Van lane: closed vans with the full cycle (built 2026-12-23; Tom's verdict is open)
- [x] 8 Parcels and codes: sizes, mailers, labels, code boards (built 2026-12-23; Tom's verdict is open)
- [x] 9 Materials and light: shared surfaces, lamps, bloom, Film, Dev rows (presets row: stimming-bldu)
  - [x] 9a Lamps light the hall at night (Tom, 2026-12-23: 'Start the lamps'; built 2026-12-23; Tom's verdict is open)
  - [x] 9b Soft glow on the lamps (Tom, 2026-12-23: 'Start the glow'; built 2026-12-23; Tom's verdict is open)
  - [x] 9c Film look, as a Look setting; Lively stays the default (Tom, 2026-12-23: 'Start the Film look'; built 2026-12-23; Tom's verdict is open)
- [x] 10 Cuts and Ride, boom to van (built 2026-12-23; Tom's verdict is open)
- [x] 11 Hardening: frame time, idle, reduced motion, sizes (Tom, 2026-12-24: 'Start step 11'; Tom's verdict on the live speed is open)
  - [x] 11a Draw only the moving copies in view; same picture to the pixel in all 22 views and 14 places of a ride
  - [x] 11b Idle stops all work and input wakes it. Reduced motion: every view, event and ride holds still; the Falling box view turned about 1 degree and now does not
  - [x] 11c Graphics reset: the hall comes back the same to the pixel; no change was needed
  - [x] 11d Sizes: 1280 x 800, 375 x 812 and 812 x 375 show every view and event; no change was needed
- [x] 12 Switch the default (Tom, 2026-12-24: 'no finish out'); the first hall is at ?hall, the station stays at ?station; docs

## Summary of Changes

- The hub is the default page of Parcel sorter. Each box goes from a dock door over belts, a scan tunnel, a loop and a chute to a cage and a van, or down a line-haul drop.
- It has 22 views, a ride with any box, four times of day, four events, a sleeping cat, lamps, a soft glow and a Film look.
- Only the moving copies in view draw.
- The first hall opens at ?hall and the small station at ?station. An old ?flow link still opens the hub.
- Open: Tom's verdict on the looks and on the live speed.
