---
# stimming-u4ly
title: 'Robot car park: each load has its own speed: empty 2x, car 1.3x, van 1x'
status: in-progress
type: task
priority: normal
tags:
    - toy:carpark
created_at: 2026-12-24T11:30:56Z
updated_at: 2026-12-24T11:33:03Z
parent: stimming-i9j0
---

Tom, 2026-12-24: "empty panels also travel at 2x speed -- not just elevators -- cars travel at 1.3x speed when loaded on panel and elevator -- vans at 1x speed for panel and elevator when loaded".

- [x] One rule for all garages (`paceOf` in `src/lot.ts`): lifts, cranes and pallet slides
- [x] A car that comes in during a rush does not leave again in that rush
- [x] Tests for each speed in each garage; doc
- [x] Seen on the page, pushed
- [ ] Tom verdict

Rush hour on the Tower: 16 cars in 166 to 238 s (was 208 to 272 s).
