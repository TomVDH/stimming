---
# stimming-ibed
title: 'Sonder: the shell follows the apartments, corner tower first'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-17T20:03:25Z
updated_at: 2026-12-17T20:32:34Z
parent: stimming-msj1
---

Tom, 2026-12-17: 'Mis match between apartments and outershell of buildimg', then 'Rebuild the corner tower'.

- [x] Windows, solid bays and balconies come from the rooms behind them
- [x] Plans repeat in bands of floors
- [x] Clash counts before and after (corner, 10 seeds: shared balconies 18% to 0, solid-only bedrooms 20% to 0, living rooms with a solid bay 41% to 0)
- [x] Corner rooms show the real city through both windows (Tom, 2026-12-17)
- [x] Frame time, slim, 1389x1248, see-through against old glass, one run each: wide 11.8 / 11.5 ms, close 13.2 / 11.6 ms
- [x] Pictures for Tom
- [x] The other four towers (Tom, 2026-12-17: 'Rebuild all four')

## Summary of Changes

The shell of all five towers comes from the floor plans: `followRooms`, `planAt` and `baysAt` in `vancouver.js`. Plans repeat in three bands. Corner rooms show the real city. No solid bays remain.
