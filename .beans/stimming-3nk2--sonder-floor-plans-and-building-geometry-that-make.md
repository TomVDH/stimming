---
# stimming-3nk2
title: 'Sonder: floor plans and building geometry that make sense'
status: todo
type: task
priority: high
created_at: 2026-12-17T09:04:24Z
updated_at: 2026-12-17T09:04:24Z
parent: stimming-msj1
blocked_by:
    - stimming-nfs1
---

Tom, 2026-12-17: look at the floor plans and the geometry of the building. Shared change: needs Tom's yes.

Measured 2026-12-17 (12 seeds, 14 extra floors). Rooms of different homes overlap, so the same space is drawn as two rooms:

| Tower | Floors with an overlap | Largest |
|---|---|---|
| Slim | 96% | 2.3 m2 |
| Pair | 95% | 1.7 m2 |
| Corner | 84% | 1.8 m2 |
| Stepped | 4% | 1.6 m2 |
| Point | 0% | none |

Likely cause, not yet proven: walls snap to the nearest mullion on each face on its own.

- [ ] Test: no two rooms on a floor overlap
- [ ] One snap per wall, shared by both sides
- [ ] Blank walls: a run of three solid bays leaves a large dead area on the point tower's sides (seen at yaw -45)
- [ ] The core, lifts, stairs and columns line up from podium to roof
- [ ] Balcony doors open from living rooms and bedrooms, never from a solid bay
- [ ] A plan sheet per tower, for Tom to read
