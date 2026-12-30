---
# stimming-cjs1
title: 'The Drive, segment 1: North Grandview Highway to East 5th'
status: in-progress
type: task
priority: normal
tags:
    - toy:eastvan
created_at: 2026-12-28T01:38:42Z
updated_at: 2026-12-28T09:13:37Z
parent: stimming-swwu
---

About 300 m. It joins the Commercial–Broadway block. Stages, one look by Tom after each: grey, traffic, people, materials, green, lamps and rain. Starts when segment 0 stands and the segment before it is grey.

## Plan

From North Grandview Highway to East 5th: 248 m, 18 houses on the Drive and 24 or more behind them. It climbs 5.8 m.
Cross streets: North Grandview Highway (west side), East 7th (east side), East 6th, East 5th.
Its south end lies on the Commercial–Broadway block for the first 15 m or so, on the east side: one house stands in both places. That block's chat (`vancouver-cmml-bdwy`) hears of each change there.

Each stage is one look by Tom. The next one starts on his word.

| | Stage | What he sees | Needs first |
|---|---|---|---|
| 1 | Grey | The true hill (`stimming-8d97`), true roof heights, kerbs, crossings, lanes with their walls | The city data |
| 2 | Traffic | Cars stop at the lights and at the crossings, and turn off. The trolleybuses stop, with wires and poles up | Lights, crossings and stops from the map |
| 3 | People | They cross, wait at the stops, board, and go in at the shop doors | Stage 2 |
| 4 | Materials | First plain fronts on all 18 houses, in colours read from pictures. Then the houses that Tom names, one at a time | Kit steps 1 and 2 of `stimming-swwu` |
| 5 | Green | The street trees at their true places, with true heights and kinds | Kit step 3 |
| 6 | Lamps | Lamps on the city's posts, lit windows, and shadows of people and cars from the lamps | Stage 4 |
| 7 | Rain | Wet street, puddles on the slope, dry under the awnings | The mirror on a hill |

No shop, operator or maker names on any front.

## Downloads: fetched on 2026-12-27, on Tom's word "Yes, download them"

The four city files are 11.3 MB in all, more than the guess below: the contour lines alone are 10.2 MB.

One fetch for the whole street, so that no later segment needs another. The sizes are guesses from the files of the Commercial–Broadway block.

| What | File | Source | Size | Licence |
|---|---|---|---|---|
| Height of the ground, lines 1 m apart | `elevation-contour-lines-1-metre-contours` | City of Vancouver open data | Up to 5 MB | Open Government Licence - Vancouver 1.0 |
| Houses with roof heights and roof kinds, 2009 | `building-footprints-2009` | the same | About 0.2 MB | the same |
| Street trees: place, height, kind | `public-trees` | the same | About 0.2 MB | the same |
| Lamp posts | `street-lighting-poles` | the same | About 0.1 MB | the same |
| Houses, streets, lights, crossings, bus stops, the park: here since 2026-12-27 | `osm.json` | OpenStreetMap | 2 MB | ODbL 1.0 |

The city's four files are together up to 6 MB, into `eastvan/bake/raw/drive/`, which is not in git.

Already here, with the same licences:

- The ground of segment 1, from the contours of the Commercial–Broadway block.
- `eastvan/data/drive.json`: houses, trees and posts round East 4th. It gives heights for 9 of the 25 houses here, and for 37 of the 43 of segment 2.

Not needed: the city's laser scan of 2022 (1 GB, by hand only). A house newer than 2009 gets its height from its floors.

## Houses on the Drive

Metres run north from North Grandview Highway. Place, width and floors: OpenStreetMap. Look: read by eye from Street View, July and August 2024. No name goes on a model.

| Metres | Side | Wide | Floors on the map | Look |
|---|---|---|---|---|
| 34 to 80 | West | 46 m | 1 | Long low market: dark grey awning over the whole front, open stalls with crates, white piers |
| 80 to 89 | West | 10 m | 2 | Black, two floors, a balcony with a rail, two shops |
| 89 to 99 | West | 10 m |  | Green, three floors, white bands, brick at the street. Then a gap with parked cars |
| 109 to 120 | West | 11 m | 1 | Low, pale, wide windows |
| 119 to 129 | West | 9 m | 1 | Yellow, one floor, barred windows |
| 129 to 148 | West | 19 m | 3 | Blue, three floors, yellow window frames, two dark figures on the wall, flags on the roof. A bus shelter before it |
| 169 to 210 | West | 41 m | 2 | Two floors, white over dark red over dark blue, a long strip of low windows, almost no door |
| 210 to 221 | West | 11 m |  | White upper floor, blue awning |
| 221 to 230 | West | 10 m |  | Black sloped awning, wooden windows, a wooden terrace on the road |
| 230 to 240 | West | 10 m |  | White brick, one floor, two wide windows |
| 240 to 250 | West | 10 m |  | White, one floor, two shops |
| 0 to 48 | East | 48 m | 1 | Low, closed, brown shingle awning, covered windows |
| 69 to 125 | East | 56 m | 3 | Tan brick, three or four floors, with a red wooden part in the middle, balconies, six or more shops with awnings |
| 125 to 141 | East | 16 m |  | Two floors, grey, white and green awnings, fruit stalls |
| 140 to 148 | East | 8 m |  | Dark red brick, one floor, white awning, wooden shop front |
| 170 to 198 | East | 28 m |  | Low, dark, glass front, a flat canopy. Then a car park with a wire fence |
| 215 to 222 | East | 8 m |  | Pink, two floors |
| 222 to 230 | East | 8 m |  | Blue with yellow, two floors, a porch upstairs |

Every house was seen once, most of them well. The low house at 109 m, the pink and the blue house need a closer look.

Models of their own, one at a time (proposal): the long market, the blue hall with the figures, the tan brick flats, the green house, the low dark house with its car park, and the pink and blue pair. The others get their front from their row.

## Street

Lights at North Grandview Highway and at East 6th (147 and 169 m). Bus stops at 131 m (west, with a shelter) and 186 m (east).

Tom, 2026-12-27, on the hill: "Good, start segment 1".

## Stage 1, grey: built 2026-12-28

- [x] The highway at its true angle, round corners at East 7th, 6th and 5th, pavements along the side streets
- [x] Middle line, lane lines, painted crossings, lines where cars wait
- [x] Roof edges, pitched roofs, the two heights of the flats and the hall, the market's awning, the car park on a roof
- [x] Three car parks, one with a wire fence
- [x] Tom's look: "Good, build the traffic"

Left out: ramps in the kerbs, and fences or walls along the lanes. The map has none, and they are hard to see from above.
The map's houses moved 1.4 m to the east. Check this again for each segment: farther north the city's outlines lie in another place.

## Stage 2, traffic: built 2026-12-28

- [x] Lights at the highway and at East 6th, and cars that wait there
- [x] Cars turn off, turn in and cross
- [x] Ten bus stops at their real places, four trolleybuses, wires and posts over the whole street
- [x] Tom's look: he went on to the buildings

Left out: left turns, shelters, and lights past East 5th. The wires and posts stand on the whole street, because the buses drive all of it.
Time: a free run at 923 by 926 points has 8 ms a frame in the middle. The traffic takes 0.16 ms a step in Node.

Tom, 2026-12-28, on the traffic stage: "Wanna start modelling the buildings segment per segment honestly." So the buildings come before the people.

## Stage 3, buildings: built 2026-12-28

This stage takes the place of stage 4 in the table. The people come after it.

- [x] Real fronts and colours on the 19 houses on the Drive, after Street View
- [x] Plain painted walls on the houses behind, which have no picture
- [x] Lit windows after dark
- [x] Compared with the pictures: the flats' brick, the green and pink houses' colours and the black house's windows were put right
- [ ] Time of a frame with the new fronts: the Mac was too busy to measure
- [ ] Tom's look

Left out: shelters, the wooden terrace on the road, and all names and signs.

Tom, 2026-12-28, after his look: "lets inclue trees too and do another pass on the buildings ensure you save screenshot sso you dont have to agentically walk thru -- also car headlights!!"

## Stage 3b, second pass: built 2026-12-28

- [x] Reference pictures saved, 27 of them, outside git
- [x] Closed shop: round stair to its roof, paler blinds, rusty metal edge. Pink house: a deep balcony. Blue house: yellow base, barred doors, orange band. Low pale house: grey-brown front, white sides. Hall: salmon upper walls. Flats: paler brick, striped terrace, planters
- [x] Blinds behind windows, and plain papers on shop windows
- [x] 58 street trees at the city's places
- [x] Headlamps light the road after dark
- [ ] Time of a frame in a shown pane. In the hidden pane, on a busy Mac: 33 to 50 ms, with and without the trees
- [x] Tom's look: "Good, start segment 2"

