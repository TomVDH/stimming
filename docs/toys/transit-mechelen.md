<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub, Mechelen: Mechelen station (`transit/src/mechelen/`)

A place in Transit hub ([transit.md](transit.md)), next to Classic, Vancouver and Brussels. Settings, Place, or `?place=mechelen`.

## Idea

The railway station of Mechelen as it is planned for 2030, at true size. Twelve tracks lie under a roof of white waves. Below them are an open hall with a slanted road for buses, a level for bicycles, a road tunnel, and a car park with the bus station on its roof. The left face cuts through all of it.
It is the fourth diorama on the shared kit. The block stands in plain grey. Nothing moves. The stages and the sources stand in bean `stimming-oz7v`.

## Rules

- What stands today comes from `bake/mechelen.py`. Never move a track, a platform or a house by hand.
- What the plan adds is a guess from the project's pictures and its brochure of 2017. It lives in `dims.ts`, in metres, with its test.
- The design pictures are to look at only. Never copy or trace them.
- No operator, shop or maker names, numbers or logos.
- Each stage is one look by Tom.

## Direction

Tom, 2026-12-26: "Maybe somewhere in Mechelen, Mechelen Station perhaps". The block is the "Station square"; the time is "no the finished one"; the first view is "Over the bus station"; the start is "now", beside Brussels.
Tom, 2026-12-26: "Yes, build it grey".

## Controls

<!-- gen:bar -->
| Group | Holds |
|---|---|
| Choice | None |
| Actions | None |
| Slider | None |
| How to play | Drag, wheel or pinch, arrow keys, + and −, Home |
| Settings | Place (Classic, Vancouver, Brussels, Mechelen), Time of day (Noon, Afternoon, Golden hour, Dusk), Look (Lively, Film), GI and ray tracing, Quality, Reset |
| Dev (`?dev`) | The toy's own group: Camera. The shared modules' groups: Daytime, Daylight, Block light, Traced shadows, Probe GI, Block surfaces, People, Colour grade, Film, Cutaway, Slow TV |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing |
| Drag | Turns and tilts the block. A low view from the bus station looks into the car park and the tunnel |
| Keys | Arrows turn and tilt, + and − zoom, Home goes back |
| Wheel, pinch | Zooms in at the pointer, or out to the whole block |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three; `BufferGeometryUtils` |
| Importmap | Word for word |
<!-- /gen:stack -->

A block with depth and a camera that turns round it is a Scene.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/diorama/` | Parts, cutaway, surfaces, light, rays, camera, day, loop, people. Guide: `docs/guides/diorama.md` |
| `shared/stim.js` | `initPage` |
| `shared/conditions.js`, `daytime-fx.js` | The weather state, dry for now, and the hour |
| `shared/film-dev.js`, `fxrows.js`, `grade-fx.js`, `probegi-fx.js` | Dev rows and values |
| `shared/vehicles/index.js`, `vehicles-fx.js` | An empty set, for the rays. No vehicle drives yet |
<!-- /gen:shared -->

## Files

<!-- gen:files -->
| File | Role |
|---|---|
| `transit/src/mechelen/` | See its `README.md`. The bundle is `transit/dist/mechelen.js` |
| `transit/src/lines.ts`, `transit/src/shapes.ts` | Lines on a map, and shapes at an angle, for any place |
| `transit/bake/mechelen.py` | Writes `map.ts` from the map data |
<!-- /gen:files -->

## Render pipeline

As Transit hub (`docs/toys/transit.md`), with no lamps, no rain and no vehicles.
The roof is a sheet that follows a wave. The distance field knows it as flat boxes inside the sheet, one for each 2.65 m, so the kit needed no change.
The clear strips and walls are the kit's `pane`. They cast no shadow.
Nothing runs on past the left face: it is a clean cut. The houses and the office are the kit's back walls and sink when they are in the way.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail` from `shared/detail.js`, at the shell's caps |
| Slow-frame step | `detail` |
| Idle | The loop rests while the view stands still |
| Reduced motion | A drag turns with no ease and no throw |
| Start-up | Shell default. A build error or a failed module shows the fail line |
| Measured | Nothing yet |

## State and storage

| Key | Holds |
|---|---|
| `stimming.mechelen.*` | This place's settings and Dev row values |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| OpenStreetMap contributors: tracks, platforms, the Tangent, streets, the standing roof's ends | Data | ODbL 1.0 | `CREDITS.md` |
| Digitaal Vlaanderen: house outlines (GRB) and heights (height model II, 2013 to 2015) | Data | Modellicentie voor gratis hergebruik v1.0 | `CREDITS.md` |
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/mechelen.test.mjs`: twelve tracks cross the block, each with its platform beside it, and a train clears every platform. The roof has the length of the one that stands and clears a train. The levels, the tunnel, the stairs, the well, the 17 bus stops and the slanted road keep clear of each other. Everybody stands on a floor.

## Known issues

- The hall, the levels, the slanted road, the squares, the bus station and the small office are guesses. No plan with measures was found.
- The wave's length, its low points and the feet of the arches are read from photographs. Only the height of 13 m is published.
- The map shows a building site at tracks 7 and 8. Track 7 and four platforms are moved or widened to fit the finished station.
- The ground is flat here. The real Arsenaal side lies about 0.5 m lower.
- The hall is dark: no lamp stands yet.
- The sun is right at noon only, as in Brussels.
- No favicon: `tools/favicons.mjs` launches a browser, so Tom runs it.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-1j4f`; plan and stages: `stimming-oz7v` |
| Plans | In the bean |
| Version | None |
