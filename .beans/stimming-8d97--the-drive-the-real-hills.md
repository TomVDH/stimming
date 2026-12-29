---
# stimming-8d97
title: 'The Drive: the real hills'
status: in-progress
type: task
priority: normal
tags:
    - toy:eastvan
created_at: 2026-12-28T03:52:16Z
updated_at: 2026-12-28T04:26:07Z
parent: stimming-swwu
---

Tom, 2026-12-27: "real altimetry on the drive too pls so like hill inclines etc".

The grey strip is flat. The real street is not.

| Metres from North Grandview Highway | Height over the sea | From |
|---|---|---|
| 0 | 30.5 m | City contours, already here |
| 100 | 32.0 m | the same |
| 200 | 34.3 m | the same |
| 260, East 5th | 36.3 m | the same |
| About 720, near Graveley | About 45 m | Coarse height map, 30 m cells, roofs in it |
| 1,140, William | About 38 m | the same |

So it climbs about 14 m, and then goes down about 7 m. It also falls to the west: about 3 m from the Drive's middle to the west edge at 200 m.
The contour lines here stop at 40 m, because only the lines near the station were fetched. The hilltop needs the lines from 38 to about 48 m.

## Needed

- [x] Tom's yes to the download (list in `stimming-cjs1`)

## Steps

- [x] `bake/drive.py` writes the height along the street and to both sides, from the contours
- [x] Streets, pavements, lanes and soil follow it. Each house stands on its lowest corner
- [x] Cars and buses tilt with the slope. The walkers' feet stand on it
- [x] The view keeps its height over the street while it travels
- [x] The grids of the light grow by about 15 m in height. The bounced light then needs 9 layers for 6: 14,616 probes, and 16,384 fit
- [x] Tests: no step in the road, and the heights lie within 0.5 m of the contours
- [x] Time per frame: a free run at Medium had 9 ms in the middle, on a busy Mac. No clean pair with the flat strip
- [x] Tom's look: "Good, start segment 1"

## Known limit

The puddles' mirror lies in one plane. On a hill it must follow the point in view. That is a change in `shared/diorama/puddle.ts`: agree with the Transit hub chat. It shows in rain only.

## Built, 2026-12-27

Tom: "Yes, download them". Four files from the City of Vancouver, 11.3 MB in `eastvan/bake/raw/drive/`, not in git: the contour lines 10.2 MB (58 lines, 12 to 47 m), 868 houses, 1,081 trees, 354 lamp posts.

The street climbs from 30.5 m to 45.9 m near Grant, and goes down to 37.8 m at William. The steepest part is 4.9%, between Kitchener and William. 128 of the 135 houses have a real height now; before, 52 had one.
No shared file changed: the shared view works as if the street lay level, and the place lifts the camera.

- [x] The rain on the hill: it falls, and the ground gets wet. The puddles mirror nothing
- [ ] The puddles' mirror on a hill: a change in the kit, with Tom's yes
