<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub, Rotterdam: Rotterdam Centraal (`transit/src/rotterdam/`)

A place in Transit hub ([transit.md](transit.md)), next to the others. Pick it in the Place tray, or open `?place=rotterdam`. It stands there while it is still grey (Tom, 2026-12-27: "Yes, add it").

## Idea

A block of 260 by 377 m, at true size and true to the map: the station hall under its leaning steel point, fourteen tracks under a glass roof, the square with the tram stop, and the Weena with its road tunnel. The metro station and the bicycle park lie under the square.
The hall and the glass roof have their true shape. The block stands in plain grey, and nothing moves. The stages and the sources stand in bean `stimming-9wkx`.

## Rules

- What comes from the map comes from `bake/rotterdam.py`. Never move a track, a street or a roof by hand.
- Every other level lives in `dims.ts`, in metres, with its test.
- The architects' drawings are to look at and measure only. Never copy or trace them.
- No operator, maker or shop names, numbers or logos. The front has the words CENTRAAL STATION and a clock, at a later stage.
- Each stage is one look by Tom.

## Direction

Tom, 2026-12-27, on the block: "All tracks and Weena". The first view: "Over the Weena". Colours of the vehicles: "Yes, real style". The words and the clock on the front: "Yes, both". "Yes, build it grey". 2026-12-28, on the grey block, with the hall as the next step: "ok".

## Controls

| Gesture | Does |
|---|---|
| Click or tap | Nothing |
| Drag | Turns and tilts the block |
| Keys | Arrows turn and tilt, + and − zoom, Home goes back |
| Wheel, pinch | Zooms in at the pointer, or out to the whole block |

The Settings and the Dev rows are those of every place (`transit/src/bar.ts`). The traffic rows and the vehicle rows are out: nothing drives yet.

## Render pipeline

As Transit hub (`docs/toys/transit.md`), with no lamps and no vehicles.
Every side of the block is a clean cut. The office block is the kit's left wall: it sinks when it stands between the eye and the station.
`layer.ts` cuts rooms at any angle out of flat layers, so the metro's room and tunnels are true holes in the soil.
The leaning roofs are flat planes that fit the height map: their middle error is 1 to 4 cm.

| Part of the hall | From |
|---|---|
| Top, valley, roofs beside it, skylights | The height map |
| Ceiling, leaning wall, screen, the inner corner | The architects' section, checked against photographs |
| Feet, the round tip, the band under the edge | Photographs |

`hall.ts` holds the corners and the faces, and `scene/hall.ts` builds them. The hall is one closed shell: steel on top, wood under it. The distance field knows it as boxes of 1.6 m between the two.
Two photographs from the square were matched with a camera at the same spot. The edges of the steel, the wood and the glass lie on those of the photographs, by eye.
The glass roof has 44 folds of 5.4 m (`glass.ts`). Its solar panels lie where the Dutch air picture shows them. They are solid and cast a shadow, and the clear glass casts none.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail` from `shared/detail.js`, at the shell's caps |
| Slow-frame step | `detail` |
| Idle | The place opens in a still afternoon, and the loop rests. A hidden page stops |
| Reduced motion | A drag turns with no ease and no throw |
| Measured | 2026-12-28, 990 by 1413 pixels, Medium detail, first view: a forced frame takes 7 ms, the fourth lowest of 20, and about 40 ms while other programs work the Mac hard. The clear glass costs under 1 ms of it. 55,000 fixed triangles, and about 270,000 a frame in 29 calls, the shadow map included. Not measured in a free run or on a phone |

## State and storage

| Key | Holds |
|---|---|
| `stimming.rotterdam.*` | This place's settings and Dev row values |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| OpenStreetMap contributors: tracks, platforms, roofs' outlines, metro, trams, tunnel, trees | Data | ODbL 1.0 | `CREDITS.md` |
| AHN height map, version 4 (Rijkswaterstaat): the lean of the roofs, the ground | Data | CC0 1.0 | `CREDITS.md` |
| BGT base map: roads, cycle paths, islands, grass | Data | CC0 1.0 | `CREDITS.md` |
| PDOK air picture (Beeldmateriaal Nederland): which panels of the glass roof have solar cells | Data | CC BY 4.0 | `CREDITS.md` |
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/rotterdam.test.mjs`: a layer keeps its area and closes, all of the map lies on the block, and the levels lie in order. Fourteen tracks run through, and a train clears every platform. The stairs land in the passage under their holes. The metro clears its platforms and its stairs. The rooms under the square lie apart. The steel climbs to its tip, its wood hangs under it, and the tip turns with no step. The skylights, the slots and the screen lie on the hall. The solar panels cover the area that is published, and no column stands in a hole over the stairs. Trees and platforms stand clear of the trams, and everybody stands on a floor.

## Known issues

- The metro station and the bicycle park show in no view: the ground closes them on all sides. Only the metro's tunnels show, at the left and the right. Tom decides whether the ground opens (`stimming-9wkx`).
- The heights under the ground and those of the platforms come from the architects' section, good to about half a metre. The depth of the bicycle park and the way its ramp runs are guesses.
- The square is flat here. The real ground falls by 0.3 m on the square, and by 0.9 m at the west end of the Weena.
- The solar panels show no cells, and the panels have no lines between them. The steel and the wood have no pattern of their own yet. All of it comes with the materials.
- The words and the clock are not on the front yet.
- The seven skylights show no light inside. The slots in the ceiling lie under them by guess.
- Under the roof on the side to the buses, the way the ceiling meets the eaves is a guess.
- The passage under the tracks and the metro are dark: no lamp stands yet.
- A tower stands south of the Weena at the left on the map. Its foot reaches 5 m into the block, and it is left out.
- From the left the office block is gone, so its place on the ground is bare.
- No favicon: `tools/favicons.mjs` launches a browser, so Tom runs it.

## History

| | |
|---|---|
| Epic | `stimming-1j4f`; plan and stages: `stimming-9wkx`; grey block: `stimming-7b46`; hall and glass roof: `stimming-22hb` |
| Plans | In the bean |
| Version | None |
