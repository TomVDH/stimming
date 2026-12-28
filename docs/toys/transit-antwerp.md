<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub, Antwerp: Centraal station and its square (`transit/src/antwerp/`)

A place in Transit hub ([transit.md](transit.md)), next to the others. Pick it in the Place tray, or open `?place=antwerp`. It stands there while it is still grey (Tom, 2026-12-27: "Keep them there").

## Idea

A block of 440 by 110 m at true size and true to the map: Koningin Astridplein with its tram loop, the domed stone station, and the whole iron train hall behind it. Tracks lie on three levels: six on a deck, four one floor down, and four at the bottom. An opening through the middle lets daylight fall to the lowest ones. The west face cuts through two tram stations, Astrid and Diamant. The south face shows the lower tracks under the hall's iron front.
The station has its full shape: the stone fronts, the dome, the hall under it with its stair and clock, and the iron of the train hall. All of it is still grey, and nothing moves yet. The stages and the sources stand in bean `stimming-w1f9`.

## Rules

- What comes from the map comes from `bake/antwerp.py`. Never move a street, a track, a stair or a house by hand.
- Every other level lives in `dims.ts`, in metres, with its test. A height with no source is marked as a guess there.
- No operator, shop or maker names, numbers or logos. Colours follow the real Belgian ones.
- Each stage is one look by Tom.

## Direction

Tom, 2026-12-27: "Yes, Centraal first": this block comes before Opera and Rooseveltplein. The square is "As it is today". The hall is "The whole hall". The first view is "Over the square". The vehicles get "Yes, real colours", with no names.
Tom, 2026-12-27: "Yes, build it grey". "Good, build the dome".

## Controls

| Gesture | Does |
|---|---|
| Click or tap | Nothing |
| Drag | Turns and tilts the block. A low view looks into the tram stations |
| Keys | Arrows turn and tilt, + and − zoom, Home goes back |
| Wheel, pinch | Zooms in at the pointer, or out to the whole block |

The Settings and the Dev rows are those of every place (`transit/src/bar.ts`). The rows of vehicles and traffic are out: nothing drives yet.

## What is measured, and what is a guess

| Part | From |
|---|---|
| Dome, towers, roofs, the train hall's arch and its round-topped glass walls, houses, trees of the zoo | The height model, 1 m grid, flown from 2013 to 2015 |
| The deck: rails 4.7 m and platforms 5.5 m over the street | The height model, south of the hall |
| Tracks, platforms, tram loop, tunnels, stairs, the opening, the shops, shelters, street trees | OpenStreetMap |
| Lower tracks 7 m and 18 m under the street, the lowest tram platform 20 m | Wikipedia (EN and NL) |
| The half floors at 3.5 and 12.5 m, the heights of the two tram stations, the garage | Guesses |

A platform's edge keeps 1.6 m from its track: the map is good to about half a metre, and a train would cut the edge.

## The station

The outline and the roofs come from the map and the height model. What stands on the walls follows photographs on Wikimedia Commons, looked at and not copied: the floors, the windows, the arches and the ironwork.

| Part | Shape |
|---|---|
| Fronts | An arcade, two floors of windows, dormers in a steep roof. At the square a glass wall stands between two towers with eight sides; to the west and the east a tall gate |
| Dome | Four curved faces with ribs, over a square. A half-round window of 18 m in a pale ring stands in each side, over five lights |
| Hall under the dome | A square with four arms and round ceilings. A wide stair leads up to the tracks. It shows through the gates and the windows |
| Wall at the heads of the tracks | A door between columns, rows of windows, the clock, and a side house on each side. A glass fan fills the arch over it |
| Train hall | A great arch every 12 m and a light one between, two long lattice beams, a clear roof with a raised crown, and glass walls with round tops |
| Opening between the tracks | Brick walls with a tall window every 6 m on both lower floors. Four lifts stand beside it |

Statues, coats of arms and names are left out, or stand as plain shapes.

## Render pipeline

As Transit hub (`docs/toys/transit.md`), with no lamps. The ceilings under the street give light of their own, or all of it would be black.
The small ironwork and the window frames are the kit's `wire` parts: they cast no shadow, which saves half of their cost.
Every side of the block is a clean cut. The houses and the zoo's trees at the back sink when the view comes from behind them.
The distance field knows the dome as a pile of flat boxes, and the vault's metal strips as thin ones. The clear parts of the hall are the kit's `pane` and cast no shadow. The kit needed no change.
The sun comes from the north-west, so that it lights the first view. The real one never lights the station's front in the afternoon.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail` from `shared/detail.js`, at the shell's caps |
| Slow-frame step | `detail` |
| Idle | The place opens in a still afternoon, and rests while the view stands still |
| Reduced motion | A drag turns with no ease and no throw |
| Measured | 2026-12-27, with the whole station: about 151,000 triangles stand in the place, and a frame draws 698,000 in all its passes. While the view turned at 1000 by 750 points, half of the frames came within 17.5 ms and 95% within 34 ms, on a Mac that was very busy. A phone is not checked |

## State and storage

| Key | Holds |
|---|---|
| `stimming.antwerp.*` | This place's settings and Dev row values |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| OpenStreetMap contributors: tracks, platforms, tunnels, stairs, streets, square, trees | Data | ODbL 1.0 | `CREDITS.md` |
| Digitaal Vlaanderen: base map (GRB) and height model II | Data | Modellicentie voor gratis hergebruik v1.0 | `CREDITS.md` |
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/antwerp.test.mjs`: the block has its planned size, the levels lie in order, and the published depths hold. Each track reaches the south face, two run on to the north, and each lies in its room with space for a train. Trains clear the platforms and each other. No opening cuts a track. Rooms that are not joined do not cut each other. Each flight lands on two floors.

## Known issues

- The rooms behind the windows are solid. Only the hall under the dome and its arms are open.
- The stair in the hall is one straight flight. The real one parts to both sides at the top.
- The two flights from the street floor up to the deck are guesses. The map has only their ends.
- Astrid's halls between its platforms are missing, and only one of its ways down is there.
- At Astrid the southbound trams use the upper tunnel, and at Diamant the northbound ones. Between the two the tunnels must change places; here they do not.
- The concert hall on the east side is cut off behind its front.
- The low roofs beside the hall are simple.
- Between the arches the clear roof looks dark, because the place stands in the dark.

## History

| | |
|---|---|
| Epic | `stimming-1j4f`; plan and stages: `stimming-w1f9`; grey block: `stimming-gzf0`; dome and hall: `stimming-bsfa` |
| Plans | In the bean |
| Version | None |
