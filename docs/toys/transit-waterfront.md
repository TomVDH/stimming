<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub, Waterfront: Vancouver Waterfront station (`transit/src/waterfront/`)

A place in Transit hub ([transit.md](transit.md)), next to Classic, Vancouver, Brussels and Mechelen. Pick it in the Place tray, or open `?place=waterfront`.

## Idea

A block of 210 by 325 m from Cordova Street to the end of the ferry pier, at true size and true to the map. The street and the old station stand on a shelf. The metro, the commuter train and a freight yard lie 9 m under it. A covered walkway crosses the tracks to a floating pier with two ferries. The left face cuts through the metro's platform.
It is the fifth diorama on the shared kit, and the only one with water. The block stands in plain grey, and nothing moves. The stages and the sources stand in bean `stimming-yjbi`.

## Rules

- What comes from the map comes from `bake/waterfront.py`. Never move a street, a track or a house by hand.
- Every other level lives in `dims.ts`, in metres, with its test.
- No operator, shop or maker names, numbers or logos. The newest ferry carries a real artwork: never copy it.
- Each stage is one look by Tom.

## Direction

Tom, 2026-12-27: "Waterfront first". The block is "Station, trains, ferry"; the first view is "City to harbour"; the commuter train runs at its "Real times of day"; harbour water with a mirror in the shared kit: "Yes, add it".
Tom, 2026-12-27: "Yes, build it grey".

## Controls

| Gesture | Does |
|---|---|
| Click or tap | Nothing |
| Drag | Turns and tilts the block |
| Keys | Arrows turn and tilt, + and − zoom, Home goes back |
| Wheel, pinch | Zooms in at the pointer, or out to the whole block |

The Settings and the Dev rows are those of every place (`transit/src/bar.ts`). The traffic and vehicle rows are out: nothing drives yet.

## Render pipeline

As Transit hub (`docs/toys/transit.md`), with no lamps and no vehicles.
The street slopes, and its height comes from a grid of the city's contours. Roads are cut along the grid's own faces, so they never sink into it.
Every side of the block is a clean cut. The two towers on the city side are the kit's front walls: they sink when the view comes over them.
The harbour is a still, flat sheet. The water comes next (`stimming-ce24`).

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail` from `shared/detail.js`, at the shell's caps |
| Slow-frame step | `detail` |
| Idle | The place opens in a still afternoon, and the loop rests while the view stands still |
| Reduced motion | A drag turns with no ease and no throw |
| Measured | Nothing yet |

## State and storage

| Key | Holds |
|---|---|
| `stimming.waterfront.*` | This place's settings and Dev row values |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| OpenStreetMap contributors: streets, tracks, platforms, houses, walkway, pier, shore | Data | ODbL 1.0 | `CREDITS.md` |
| City of Vancouver open data: 1-metre contours, street trees, roof heights | Data | Open Government Licence - Vancouver | `CREDITS.md` |
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/waterfront.test.mjs`: the block has its planned size, the levels lie in order, the street has no step, and the wall behind it clears every track. A train clears both platforms, the plaza, the hall and the walkway. The walkway's feet stand off the tracks and the road. A ferry fits in each dock. Everybody stands on a floor.

## Known issues

- The heights of the platforms are guesses. So are the ferry's heights.
- The contours are from 2002. The map does not give the plaza's and the hall's exact heights.
- The two towers on the city side are plain blocks. The height of the taller one comes from its number of storeys.
- The harbour has no tide.
- At night the place is dark: no lamp stands yet.

## History

| | |
|---|---|
| Epic | `stimming-1j4f`; plan and stages: `stimming-yjbi`; grey block: `stimming-y4fg` |
| Plans | In the bean |
| Version | None |
