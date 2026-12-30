---
# stimming-3nk2
title: 'Sonder: floor plans and building geometry that make sense'
status: in-progress
type: task
priority: high
tags:
    - toy:sonder
created_at: 2026-12-17T09:04:24Z
updated_at: 2026-12-17T18:45:58Z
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

- [x] Test: no two rooms on a floor overlap
- [x] No snap: plans cut glass rooms on the mullions from the start
- [ ] Blank walls: a run of three solid bays leaves a large dead area on the point tower's sides (seen at yaw -45)
- [ ] The core, lifts, stairs and columns line up from podium to roof
- [ ] Balcony doors open from living rooms and bedrooms, never from a solid bay
- [x] A plan sheet per tower, for Tom to read
- [x] Tom, 2026-12-17: living larger than bedrooms, open kitchens, no inner halls, dense low floors and spacious upper floors, doorways that lead to a hall, bath or closet

## Progress 2026-12-17

`vanUnits` rebuilt on the mullion grid; `vanPlans` drops the snap, picks a plan variant by height, and packs the open-kitchen bit and each doorway end's room behind into the shell flags. The room shader draws the open kitchen and a closet behind a doorway. Overlaps: 0% on every tower (were 92 to 100%). Open: blank walls, core alignment, balcony doors from solid bays.

Halls, 2026-12-17 (Tom: add short halls): two or more bedrooms side by side share a 1.2 m hall where the band is 6.4 m deep or more. Doorways into it show a hall with doors (behind type 4). Bedrooms reached only through a bedroom: 13587 to 8434 plans.

Merged with the light rooms on feature/sonder-next: the open kitchen uses the fixed furniture places `rmQ6` (counter) and `rmQ4` (island), so an open room has no back-corner piece and no bookcase. All five tower kinds looked at in the pane; medium tier costs the same per pixel as before.

## Dead squares and dens (2026-12-17)

- [x] Sheets draw a room and its wing as one; the wing is no blank box
- [x] Recessed balcony slab, rails and props sit in the notch, not inside the living room (sign fix in vanBuild)
- [x] Oversized bedrooms cut an ensuite, walk-in and laundry strip; the glass end stays a bedroom niche
- [x] Dens one bay, 8 to 13 m2, never a corner; penthouse masters up to 22 m2
- [x] No bath, closet or laundry has a window

## Real suites and wall slots (2026-12-17)

- [x] Nine real suite plans read; program: one foyer, laundry, main bath, master ensuite and walk-in
- [x] Circulation first: bedrooms flank the great room or open onto a hall; vanWalls places doorways
- [x] vanWalls: every solid wall run per room, what fits, the run each main piece takes
- [x] Plan sheet draws doorways and wall slots; tools/sonder-walls.mjs prints the tables
- [ ] Room shader places furniture by the wall slots
- [ ] Penthouse master over 22 m2 when no side can be cut
