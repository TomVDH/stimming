<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub, Brussels: Brussels-Midi (`transit/src/brussels/`)

A place in Transit hub ([transit.md](transit.md)), next to Classic and Vancouver. Settings, Place, or `?place=brussels`.

## Idea

The north end of the big railway station of Brussels, at true size and true to the map. 22 platform tracks run together into 15 on a viaduct. Trams pass under them in a covered street, beside avenue Fonsny. A tower of 150 m stands behind. A ticket hall and two metro levels lie under the covered street.
It is the third diorama on the shared kit. Stage 1 of 7 is built: the block in plain grey. Nothing moves. The stages and the sources stand in bean `stimming-xo4w`.

## Rules

- What comes from the map comes from `bake/brussels.py`. Never move a street, a track or a platform by hand.
- Every other level lives in `dims.ts`, in metres, with its test.
- No operator, shop or maker names, numbers or logos.
- Each stage is one look by Tom.

## Direction

Tom, 2026-12-26: "this time it will be bruxelles midi -- somewhere iwth bus and tram lines nearby -- massie station too".
Tom, 2026-12-26: the block is "the north end"; the first view is "Over avenue Fonsny"; the trams are those of "A normal year"; the metro is there "From the start"; the trains are "The real mix"; the tower stands at "Full height"; the Sunday market comes "as a last stage"; the name is "Brussels".
Tom, 2026-12-26: "Yes, build it grey".

## Controls

<!-- gen:bar -->
| Group | Holds |
|---|---|
| Choice | None |
| Actions | None |
| Slider | None |
| How to play | Drag, wheel or pinch, arrow keys, + and −, Home |
| Settings | Place (Classic, Vancouver, Brussels), Time of day (Noon, Afternoon, Golden hour, Dusk), Look (Lively, Film), GI and ray tracing, Quality, Reset |
| Dev (`?dev`) | The toy's own group: Camera. The shared modules' groups: Daytime, Daylight, Block light, Traced shadows, Probe GI, Block surfaces, People, Colour grade, Film, Cutaway, Slow TV |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing |
| Drag | Turns and tilts the block. A low view from avenue Fonsny looks into the metro station |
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
| `transit/src/brussels/` | See its `README.md`. The bundle is `transit/dist/brussels.js` |
| `transit/src/lines.ts`, `transit/src/shapes.ts` | Lines on a map, and shapes at an angle, for any place |
| `transit/bake/brussels.py` | Writes `map.ts` from the map data |
<!-- /gen:files -->

## Render pipeline

As Transit hub (`docs/toys/transit.md`), with no lamps, no rain and no vehicles.
The ceilings under the street and in the covered street give light of their own, or both would be black.
The tower, its low neighbours and the hotel are the kit's back walls: they sink when they stand between the eye and the station. The houses on the right do the same. They cast no shadow, because a shadow would stay behind when they sink.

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
| Measured | 2026-12-26: while the view turns, a frame draws about 89,000 triangles in 12 calls, with the shadow map. The time of a frame is not measured: the Mac was busy |

## State and storage

| Key | Holds |
|---|---|
| `stimming.brussels.*` | This place's settings and Dev row values |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| OpenStreetMap contributors: tracks, platforms, trams, metro, trees | Data | ODbL 1.0 | `CREDITS.md` |
| UrbIS, Brussels Region: buildings and bridges in 3D, street surfaces | Data | CC0 1.0 | `CREDITS.md` |
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/brussels.test.mjs`: each of the 19 tracks finds its way through the switches to the city. The tracks lie on the viaduct, and a train clears every platform. A tram fits in the covered street. The metro's platforms stand in their room, a train clears them, and the stairs land on a floor. The tower stands whole on the block. Everybody stands on a floor.

## Known issues

- The street is flat here. The real one falls about 1 m under the tracks.
- The depth of the lowest platform is known. The heights of the ticket hall and the upper platforms are guesses.
- The platform roofs' height, and the size of the arched roof on the west side, are guesses from photographs.
- The map puts some platforms up to half a metre too near to a track. The bake moves those edges back.
- The sun is right at noon only. The shared sun moves the other way on this map, so the afternoon light comes from the east.
- The tram ramp from the covered street into the tunnel is not built. Its tracks end at the wall.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-1j4f`; plan and stages: `stimming-xo4w` |
| Plans | In the bean |
| Version | None |
