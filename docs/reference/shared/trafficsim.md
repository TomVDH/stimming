# `trafficsim.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Traffic sim, pure maths (stimming-dnsb; Tom, 2026-12-24: "lets get a traffic sim module started here").
- Paths: `pen()` draws straights and bends, `poseOn(chain, s)` gives the point and the heading, `sharedLane(a, b, s, u)` gives the lane that two paths share.
- Lights: `lampAt(plan, group, t)`.
- Drivers: `follow(a, ahead, moves, top, dt, rnd)` moves one vehicle by the intelligent driver model with a lag in the foot and a pause before it pulls away; `block`, `bendTop`, `canStop`, `comeIn` and `chance` help it.
- The host owns the vehicles, the map and the give-way rules.
- `TRAFFIC` holds the drivers' values; `TRAFFIC_ROWS` are its Dev rows.
- Test: `tests/trafficsim.test.mjs`.
- Transit hub is the first user.
