---
# stimming-nfs1
title: 'Sonder: a room looks the same from every side of the tower'
status: completed
type: bug
priority: high
tags:
    - toy:sonder
created_at: 2026-12-17T09:04:23Z
updated_at: 2026-12-17T09:43:04Z
parent: stimming-msj1
---

Tom, 2026-12-17: swinging round a corner, the wallpaper or the layout changes through the windows.
Measured with a node script over 5 tower kinds and 12 seeds (2026-12-17). Files: shared/megacity/near/rooms.js, vanunits.js, vancouver.js. Shared change: needs Tom's yes (rule 3).

## Causes
1. **Split rooms.** A room that wraps a corner notch is stored as two boxes (`cont` in vanunits.js). Each box gets its own walls, feature wall and furniture from the same seed. Point tower: 768 of 1,560 rooms seen from two or more faces (49%). The corner tower has no notches and no split rooms.
2. **Refurnishing.** Layout follows the light's kind (`fk` in rmRoom). A TV room has TV furniture when lit, and keeps it in the dark in only 20% of cases. A lamp room can also change when its kind is drawn again. This happens with no camera move.
3. **Solid bays seen as glass.** From the side face, the whole front of a corner room draws as glass, also where the outside has a solid wall bay (306 rooms on the point tower).
4. **Glass widths round differently** per face (3.25 against 3.5 m) in about 8% of shared rooms on the corner tower. Small, same fix.

Not a cause: the room's frame. All faces agreed on a room's front in every case.

## Work
- [x] Failing test first: one room, one description (box, front, furniture, walls) from every window
- [x] L-shaped rooms as one space with one layout
- [x] Furniture fixed by room use and seed, never by the light
- [x] Solid bays drawn solid from inside
- [x] One glass width per room, computed once in the plan
- [x] Before and after captures at a notch, at yaw -25, -45, -65

## Summary of Changes
- vanPlans writes plans.shell: one record per room, the same from every window. The shader draws a notched room as one space with a wing.
- A penthouse wing took its light from another bedroom of the same name. Fixed.
- Paint, art, feature wall and ceiling used a key that changed per face (rmTowerK). Tom saw it, 2026-12-17. The key is now the tower's.
- A near room keeps its light kind, so its furniture stays. Solid bays are solid inside. Lamps turn to the eye.
- Test: tests/sonder-rooms-same.test.mjs. Checked at four angles on three rooms in the Browser pane.

## Left over
- Flat cards that do not turn: odd pieces by the back wall (piano, bike, easel, drums), sill things, the paper star.
- A cat shows only through its own window's face.
