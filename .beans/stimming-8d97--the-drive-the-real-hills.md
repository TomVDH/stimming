---
# stimming-8d97
title: 'The Drive: the real hills'
status: todo
type: task
created_at: 2026-12-28T03:52:16Z
updated_at: 2026-12-28T03:52:16Z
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

- [ ] Tom's yes to the download (list in `stimming-cjs1`)

## Steps

- [ ] `bake/drive.py` writes the height along the street and to both sides, from the contours
- [ ] Streets, pavements, lanes and soil follow it. Each house stands on its lowest corner
- [ ] Cars and buses tilt with the slope. The walkers' feet stand on it
- [ ] The view keeps its height over the street while it travels
- [ ] The grids of the light grow by about 15 m in height. The bounced light then needs 9 layers for 6: 14,616 probes, and 16,384 fit
- [ ] Tests: no step in the road, and the heights lie within 0.5 m of the contours
- [ ] Time per frame, against the flat strip
- [ ] Tom's look

## Known limit

The puddles' mirror lies in one plane. On a hill it must follow the point in view. That is a change in `shared/diorama/puddle.ts`: agree with the Transit hub chat. It shows in rain only.
