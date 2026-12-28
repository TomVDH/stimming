<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub, the Drive: one long street (`transit/src/drive/`)

A trial place in Transit hub ([transit.md](transit.md)). It opens at `?place=drive` only; the Place tray leaves it out.

## Idea

Commercial Drive from North Grandview Highway to William Street: 1,168 m, 120 m wide, 135 houses as grey boxes, on the real hill. It proves that one page can hold a long street before any real building is drawn. The plan and its five segments stand in bean `stimming-swwu`; this strip is segment 0, `stimming-umts`.

## Rules

- What comes from the map comes from `bake/drive.py`. Never move a street or a house by hand.
- Height 0 is 28 m over the sea. The street is level across; the land beside it follows the city's contour lines.
- Every other size lives in `dims.ts`, in metres.
- No shop, operator or maker names.
- Each stage is one look by Tom.

## Direction

Tom, 2026-12-27: "I want the full stretch of the drive up until Grandview park -- big job -- we need to bean this -- and work in segments". "One long street". "Yes, build it grey".
Tom, 2026-12-27, on the flat strip: "real altimetry on the drive too pls so like hill inclines etc". On the city's files: "Yes, download them".

## Controls

| Gesture | Does |
|---|---|
| Drag | Travels along the street, and tilts |
| Shift and drag, or two fingers | Turns the view |
| Wheel, pinch | Zooms in at the pointer, or out. A wheel to the side travels |
| Keys | Left and right travel, with Shift they turn. Up and down tilt, + and − zoom, Home goes back |

## Render pipeline

As Transit hub, with no lamps. What runs over the whole street, and what follows the view:

| Part | Where |
|---|---|
| Streets, houses, traffic | Whole street |
| The field of the big boxes | Whole street, cells of 0.8 m. It casts the houses' shadows at every level of detail (`uFar`) |
| The soft light | Whole street, cells of 1.5 m |
| The bounced light | Whole street, one probe each 10 m along, 8 m across and 4 m up |
| The shadow map: cars, people, curbs | Follows the view (`WORLD.follow`), by whole texels |
| The walkers | Move on the whole street; only those near the view are drawn |

A drag on this place travels, because `makeView` has a `rail`. That view works as if the street lay level; `climb()` in `view.ts` lifts the camera by the street's height.
A row of houses that sinks leaves its level floors (`floors()` in `scene/land.ts`).

## Measured

2026-12-27, a busy Mac, 1300 by 800 pixels. A forced frame waits for the graphics card.

| | High | Medium | Low |
|---|---|---|---|
| Along the street, dry | 35 ms | 16 ms | 13 ms |
| Along the street, rain | 47 ms | 25 ms | |
| Commercial–Broadway, for comparison | 49 ms | 29 ms | 22 ms |

- A free run at Medium, dry: 60 frames a second in the middle, 28 ms for the slowest twentieth.
- With the hill, the same day: a free run at Medium had 9 ms in the middle and 56 ms for the slowest twentieth. The Mac was busy, so the two runs do not compare.
- All scripts of the page: 1.9 MB, unpacked.
- First picture: 1.3 to 3.6 s when the browser has the shaders, 22 to 29 s on the first visits.
- Shapes of the grey strip: 8 MB, 0.2 million triangles. The Commercial–Broadway block has 146 MB and 1.5 million.

## Known issues

- In full detail the street would take about 230 MB of shapes, most of it trees. Packed, with trees as copies, about 25 to 30 MB. The steps stand in `stimming-swwu`; they come before the materials of segment 1.
- In rain the puddles mirror nothing: the kit's mirror lies in one plane, and the street is a hill. The rain falls and the ground gets wet as before.
- The trench's bank in the south-west corner is left out.
- A narrow gap between two houses is black: no probe of the bounced light stands in it.
- 7 of the 135 houses have a guessed height. Most of the others are from 2009.
- The trolleybuses have no poles up and no wires yet.
- No lamps, trees or materials. At night the place is dark.
- Cars do not stop at the crossings, and none turns off.

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| OpenStreetMap contributors: streets, lanes, houses | Data | ODbL 1.0 | `CREDITS.md` |
| City of Vancouver open data: 1-metre contours, house heights of 2009 | Data | Open Government Licence - Vancouver | `CREDITS.md` |

## Tests

`tests/drive.test.mjs`: the hill lies within 0.5 m of the contour lines and has no step, each house stands on its land, the cross streets lie in order, no house stands on the Drive, the pavements stop at the cross streets, the traffic runs for half an hour with no touch and both buses use their stops, cars keep right, and the walkers keep out of the houses. `tests/diorama.test.mjs`: the rail's drag, and the shadows that follow by whole texels.

## History

| | |
|---|---|
| Epic | `stimming-1j4f`; plan: `stimming-swwu`; this strip: `stimming-umts` |
| Version | None |
