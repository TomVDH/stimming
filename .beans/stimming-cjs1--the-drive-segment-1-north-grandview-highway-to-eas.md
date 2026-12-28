---
# stimming-cjs1
title: 'The Drive, segment 1: North Grandview Highway to East 5th'
status: draft
type: task
priority: normal
created_at: 2026-12-28T01:38:42Z
updated_at: 2026-12-28T03:52:17Z
parent: stimming-swwu
---

About 300 m. It joins the Commercial–Broadway block. Stages, one look by Tom after each: grey, traffic, people, materials, green, lamps and rain. Starts when segment 0 stands and the segment before it is grey.

## Plan

From North Grandview Highway to East 5th: 248 m, 25 houses, 17 of them on the Drive. It climbs 5.8 m.
Cross streets: North Grandview Highway (west side), East 7th (east side), East 6th, East 5th.
Its south end lies on the Commercial–Broadway block for the first 15 m or so, on the east side: one house stands in both places. That block's chat (`vancouver-cmml-bdwy`) hears of each change there.

Each stage is one look by Tom. The next one starts on his word.

| | Stage | What he sees | Needs first |
|---|---|---|---|
| 1 | Grey | The true hill (`stimming-8d97`), true roof heights, kerbs, crossings, lanes with their walls | The city data |
| 2 | Traffic | Cars stop at the lights and at the crossings, and turn off. The trolleybuses stop, with wires and poles up | Lights, crossings and stops from the map |
| 3 | People | They cross, wait at the stops, board, and go in at the shop doors | Stage 2 |
| 4 | Materials | First plain fronts on all 17 houses, in colours read from pictures. Then the houses that Tom names, one at a time | Kit steps 1 and 2 of `stimming-swwu` |
| 5 | Green | The street trees at their true places, with true heights and kinds | Kit step 3 |
| 6 | Lamps | Lamps on the city's posts, lit windows, and shadows of people and cars from the lamps | Stage 4 |
| 7 | Rain | Wet street, puddles on the slope, dry under the awnings | The mirror on a hill |

No shop, operator or maker names on any front.

## Downloads: nothing is fetched before Tom's yes

One fetch for the whole street, so that no later segment needs another. The sizes are guesses from the files of the Commercial–Broadway block.

| What | File | Source | Size | Licence |
|---|---|---|---|---|
| Height of the ground, lines 1 m apart | `elevation-contour-lines-1-metre-contours` | City of Vancouver open data | Up to 5 MB | Open Government Licence - Vancouver 1.0 |
| Houses with roof heights and roof kinds, 2009 | `building-footprints-2009` | the same | About 0.2 MB | the same |
| Street trees: place, height, kind | `public-trees` | the same | About 0.2 MB | the same |
| Lamp posts | `street-lighting-poles` | the same | About 0.1 MB | the same |
| Lights, crossings and bus stops | Overpass API | OpenStreetMap | About 0.2 MB | ODbL 1.0 |

Together about 6 MB, into `eastvan/bake/raw/drive/`, which is not in git.

Already here, with the same licences:

- The ground of segment 1, from the contours of the Commercial–Broadway block.
- `eastvan/data/drive.json`: houses, trees and posts round East 4th. It gives heights for 9 of the 25 houses here, and for 37 of the 43 of segment 2.

Not needed: the city's laser scan of 2022 (1 GB, by hand only). A house newer than 2009 gets its height from its floors.
