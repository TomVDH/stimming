---
# stimming-hrjo
title: 'Robot car park: two entrances side by side'
status: completed
type: task
priority: normal
tags:
    - toy:carpark
created_at: 2026-12-23T21:33:14Z
updated_at: 2026-12-23T21:50:36Z
parent: stimming-i9j0
---

Tom, 2026-12-23: "two entrances beside one another", then "Start the two entrances". Design: `docs/plans/carpark-models.md`, Two entrances.

- [x] Planner: a second goal and a locked slot, with tests
- [x] Run: two fetches overlap, one per door
- [x] Scene: second door, turntable, lanes, barrier
- [x] Better layout, one long barrier, both doors in step (Tom, 2026-12-23)
- [x] Slow TV: the garage works by itself (Tom, 2026-12-23)
- [x] Checked on the page, doc updated

## Summary of Changes

- Doors at rows 1 and 4, 8.7 m apart. Two in lanes side by side under one long barrier, out lanes outside.
- A second tap joins the shift: two cars leave together, and two come in together. 78 to 80 cars an hour in simulation; one door gives 51 to 53.
- Slow TV (`shared/slowtv.js`) fetches random cars, mostly pairs, until a touch or sleep.
- New test: `tests/carpark-run.test.mjs`.
