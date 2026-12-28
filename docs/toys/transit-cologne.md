<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub, Cologne: the main station and the cathedral (`transit/src/cologne/`)

A place in Transit hub ([transit.md](transit.md)), next to the others. Pick it in the Place tray, or open `?place=cologne`. It stands there while it is still grey (Tom, 2026-12-27: "Keep them there").

## Idea

A block of 460 by 220 m from the cathedral's west front to the Rhine, at true size and true to the map. Eleven tracks run through the old arched hall and under a roof of glass peaks. They go round one curve and over the bridge, between two kings on horseback. The cathedral stands beside them, 157 m high. The station square lies between the two, with wide stairs up to the cathedral's terrace. The Stadtbahn runs below.
The block stands in plain grey, and nothing moves yet. The stages and the sources stand in bean `stimming-s5pz`.

## Rules

- What comes from the map comes from `bake/cologne.py`. Never move a street, a track or a house by hand.
- Every other level lives in `dims.ts`, in metres, with its test.
- No operator, shop or maker names, numbers or logos. Trains take the colours of the real ones.
- Each stage is one look by Tom.

## Direction

Tom, 2026-12-27: the block is "B, with the bridge"; the first view is "Over the curve"; the trains have "real colours"; the map data: "Yes, download them".
Tom, 2026-12-27: "Yes, build it grey".

## Controls

| Gesture | Does |
|---|---|
| Click or tap | Nothing |
| Drag | Turns and tilts the block |
| Keys | Arrows turn and tilt, + and − zoom, Home goes back |
| Wheel, pinch | Zooms in at the pointer, or out to the whole block |

The Settings and the Dev rows are those of every place (`transit/src/bar.ts`). The vehicle and traffic rows are out: nothing drives yet.

## Render pipeline

As Transit hub (`docs/toys/transit.md`), with no lamps and no moving vehicles.
x runs to the west and z to the north. So the first view looks at the kit's front, and the cathedral is a back wall: it sinks when the view comes from the south. Its floor plan stays, with the feet of the walls and pillars. The museum sinks with it. The theatre tent on the north side and the two houses on the west side sink when the view comes over them.
What sinks casts no shadow, as the tower in Brussels. The real shadow of the cathedral falls on the square, so this is open for the materials stage.
The viaduct and the terrace are decks on walls, and the streets of the map run through under them (`raised()`).
The soil is hollow where the Stadtbahn runs. Its station shows at the west edge, and its tunnels at the north and the south edge.
The sun is turned: in the afternoon it lights the north side, which the first view shows.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail` from `shared/detail.js`, at the shell's caps |
| Slow-frame step | `detail` |
| Reduced motion | A drag turns with no ease and no throw. Nothing else moves |
| Triangles | About 480,000 in 37 calls at the first view |
| Measured | 2026-12-27, a very busy Mac (load 64), hidden pane, 1480 by 945 pixels, Medium detail, 40 forced frames: the fifth lowest took 18 ms, against 14 ms for Waterfront in the same minute. The middle one took 52 and 74 ms, so these numbers say little. Not measured on a quiet Mac, in a free run, or on a phone |

## State and storage

| Key | Holds |
|---|---|
| `stimming.cologne.*` | This place's settings and Dev row values |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| OpenStreetMap contributors: tracks, platforms, streets, houses, the cathedral, trees | Data | ODbL 1.0 | `CREDITS.md` |
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/cologne.test.mjs`: the block has its chosen size, and the map stays on it. The levels lie in order. The cathedral has its published size. Eleven ways run from the hall to the bridge with no sharp turn, and all tracks lie on the viaduct or the bridge. The old hall spans tracks 2 to 7. A train clears every platform, above and below. The stairs climb from the square to the terrace. Everybody stands on a floor, off the roads and the rails.

## Known issues

- The ground is flat at the planned levels. The state's height data was not reachable on 2026-12-27.
- Guesses: the river's level, the quay's, the depth of the Stadtbahn, the height of the glass peaks, the arch of the bridge, and the heights of most houses.
- The first arch of the bridge is cut after 47 m of its 119 m. Which of the two short arches stands on this bank is not known.
- The road by the river goes level under the bridge ramp. The real one goes down into a tunnel.
- The stairs from the platforms to the passages below show as wells only. The passages with their shops are not there.
- The theatre tent is a plain block.
- The cathedral has no shadow.
- At night the place is dark: no lamp stands yet.

## History

| | |
|---|---|
| Epic | `stimming-1j4f`; plan and stages: `stimming-s5pz`; grey block: `stimming-3wa3` |
| Plans | In the bean |
| Version | None |
