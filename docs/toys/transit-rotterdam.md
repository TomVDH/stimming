<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub, Rotterdam: Rotterdam Centraal (`transit/src/rotterdam/`)

A place in Transit hub ([transit.md](transit.md)), next to the others. Pick it in the Place tray, or open `?place=rotterdam`. It stands there while it is still grey (Tom, 2026-12-27: "Yes, add it").

## Idea

A block of 260 by 377 m, at true size and true to the map: the station hall under its leaning steel point, fourteen tracks under a glass roof, the square with the tram stop, and the Weena with its road tunnel. The metro station and the bicycle park lie under the square.
The hall and the glass roof have their true shape. Trains run on all fourteen through tracks. In the streets cars, buses, trams and bicycles drive on the ways of the map. People walk, wait, board and get off. The block is still plain grey. The stages and the sources stand in bean `stimming-9wkx`.

## Rules

- What comes from the map comes from `bake/rotterdam.py`. Never move a track, a street or a roof by hand.
- Every other level lives in `dims.ts`, in metres, with its test.
- The architects' drawings are to look at and measure only. Never copy or trace them.
- No operator, maker or shop names, numbers or logos. The front has the words CENTRAAL STATION and a clock, at a later stage.
- Each stage is one look by Tom.

## Direction

Tom, 2026-12-27, on the block: "All tracks and Weena". The first view: "Over the Weena". Colours of the vehicles: "Yes, real style". The words and the clock on the front: "Yes, both". "Yes, build it grey". 2026-12-28, on the grey block, with the hall as the next step: "ok". On the hall and the glass roof: "Good, build trains". On the trains: "Good, build streets". On the streets: "Good, build vehicles". On the vehicles: "Good, build people".

## Controls

| Gesture | Does |
|---|---|
| Click or tap | Nothing |
| Drag | Turns and tilts the block |
| Keys | Arrows turn and tilt, + and − zoom, Home goes back |
| Wheel, pinch | Zooms in at the pointer, or out to the whole block |

The Settings and the Dev rows are those of every place (`transit/src/bar.ts`). The rows of the traffic sim and of the springs are in.

## Render pipeline

As Transit hub (`docs/toys/transit.md`), with trains and no lamps.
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

## Trains

One train at a time on each track. Dutch trains keep right: of two tracks side by side, the one on the city side runs east. They run in at 15 m/s, stand about 45 to 90 s with the middle at the stairs, and leave. The track is then empty for about 70 s. About seven trains are on the block at a time.

| Tracks | Train |
|---|---|
| 2, 3, 6, 8, 9, 11 to 15 | Yellow and blue train with two floors, four or six cars |
| 3, 4, 6, 11, 12, 13 | In turn with those: a train with one floor and four cars, white and blue with yellow doors |
| 4, 6 | The train to Brussels: a Belgian locomotive and four coaches |
| 7, 8 | In turn with the yellow ones: the red high-speed train of 200 m, and the blue one of 399 m, which is longer than the block |
| 5, 10 | No platform. Now and then a yellow train passes at 22 m/s |
| 16 | A yellow train rests at the dead end, before the buffer |

Which train uses which track, and all the seconds, are guesses. The doors open on the platform's side. The block's left and right side cut through a train, so its inside shows.
The rails lie 0.76 m under the platforms, on pale sleepers in a bed of stones, one for each 62 cm.
Each track has its overhead wire at 5.31 m over the rails, the height that the shared trains are made for. Slim beams from column to column hold them, as in the architects' section. The arms are a guess. The wires are thicker than real ones, so that they show, and cast no shadow.

## Streets

`streets.ts` holds each place, and `scene/streets.ts` builds it.

| Part | From |
|---|---|
| Eleven zebra crossings, lane lines, teeth, blocks, words, arrows, ribbed guide lines | Measured on the air picture, by eye, to about 0.3 m |
| Roads, bus lanes, cycle paths, beds | The base map |
| The slope beside the station with its lawns: up to 1.2 m high | The height map |
| Roofs of the bus station, with their lean | The base map and the height map |
| Bollards | OpenStreetMap |
| Racks for bicycles: where the rows lie | The air picture. The count of places is a guess |
| Poles for the tram wires | Most stand at a mast of the base map. The others are a guess |
| Road signs, stop poles, benches, screens | Guesses. The kinds are those of the other places |

The words on the road are the Dutch words for a bus lane, the speed limit of 30, and the words at the parking places. None is a name.
Neither map has a traffic light on the block, so there is none: drivers stop for people at the zebras.
A kerb lies where a road ends at stone or grass, and not at a cycle path or a tram track.
The stairs in the bus station lead down to the metro's hall.

## Traffic

`ways.ts` holds the ways and the junctions, and `traffic.ts` moves all that drives. The ways are lines of the map. How many take each way is a guess.

| | At most | Ways |
|---|---|---|
| Cars | 26 | Both roads of the Weena, the turn between them, the street to the south and from it, the bus station, and the road tunnel with two lanes each way |
| Buses | 6, some of them bendy | Round the bus station, with two stops for each |
| Trams | 9 | Eight ways over the real tracks. Six stop at the platforms |
| Bicycles | 20 | The cycle paths, the tunnel under the tracks, and the ramp to the bicycle park, where the rider walks |
| Metro | 2 | The outer two tracks under the square |

The limit is 30 km/h, and 50 km/h in the road tunnel.
At a junction the first one goes first, and a tram a little before the others. `../junctions.ts` and `../driving.ts` do this for Brussels too.
About 490 bicycles stand in the racks. Near the eye they are the full model, and farther away the simple one. A few cars stand beside the bus station.
Drivers and cyclists stop for people at a zebra. After 12 s the people let a car go. A cyclist also brakes for someone on the path, and rides round after 3 s.

## People

`floors.ts` holds the floors, the stairs and the doors, `zebras.ts` the crossings, and `people.ts` the stops and the places where people come in. The shared crowd (`shared/diorama/crowd.ts`) moves them.

| | |
|---|---|
| How many | About 800 in the afternoon, 1,050 at most, and few at night. A phone shows half. Guesses |
| They come in | At the pavements on the faces of the block, at the north entrance, at the far ends of the platforms, and from the metro |
| They board | At twelve platform edges, four tram stops and four bus stops |
| They cross | At six zebras, and at the ends of the tram platforms |
| Doors | Six open doors in the glass of the hall. Their places are a guess |

People take the escalators from the passage to the platforms, or the walkway over the tracks. Each step of a way lies on a floor, clear of beds, trees, columns and racks.
Down at the metro people fade out, since its hall shows in no view.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail` from `shared/detail.js`, at the shell's caps |
| Slow-frame step | `detail` |
| Idle | The hour stands still in the afternoon. The trains run until Slow TV sleeps. A hidden page stops |
| Reduced motion | A drag turns with no ease and no throw; the trains and the people stand still |
| Measured | 2026-12-28, 990 by 1413 pixels, Medium detail, with six trains at their platforms, on a busy Mac: a forced frame takes 10 ms in the first view and 28 ms close to a platform, the fourth lowest of 20. A forced frame draws the scene twice. With the people, 2026-12-28: a step of the crowd takes 0.3 ms, and a step of the traffic 0.25 ms. The frame time has no good number yet: the Mac was too busy with other work. With the vehicles, 2026-12-28, on a very busy Mac: 17 ms in the first view and at the tram stop, and 16 ms at the bus station. A step of the traffic takes 0.3 ms. This does not compare with the older numbers, since the Mac did more at the same time. With the streets, 2026-12-28, on a busy Mac: 11 ms in the first view, at the tram stop and at a platform with fewer trains. Before the streets, the scene had about 600,000 triangles, the riders included, and the shadow map draws the trains once more. A step of the timetable takes under 0.01 ms. Not measured in a free run or on a phone |

## State and storage

| Key | Holds |
|---|---|
| `stimming.rotterdam.*` | This place's settings and Dev row values |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| OpenStreetMap contributors: tracks, platforms, roofs' outlines, metro, trams, tunnel, trees, bollards | Data | ODbL 1.0 | `CREDITS.md` |
| AHN height map, version 4 (Rijkswaterstaat): the lean of the roofs, the ground | Data | CC0 1.0 | `CREDITS.md` |
| BGT base map: roads, bus lanes, cycle paths, islands, grass, masts | Data | CC0 1.0 | `CREDITS.md` |
| PDOK air picture (Beeldmateriaal Nederland): which panels of the glass roof have solar cells, and where the paint and the racks lie | Data | CC BY 4.0 | `CREDITS.md` |
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/rotterdam-people.test.mjs`: both ends of each crossing, stair and door lie free, a way leads from each gate to each floor, and no way on foot runs over a road. In two minutes people board and cross, and no vehicle drives into anybody.
`tests/rotterdam-traffic.test.mjs`: cars and buses keep to the road, trams to the rails and cyclists to their paths. Each stop lies beside its platform. In five minutes nobody drives into another one, and nobody waits longer than two minutes.
`tests/rotterdam.test.mjs`: a layer keeps its area and closes, all of the map lies on the block, and the levels lie in order. Fourteen tracks run through, and a train clears every platform. The stairs land in the passage under their holes. The metro clears its platforms and its stairs. The rooms under the square lie apart. The steel climbs to its tip, its wood hangs under it, and the tip turns with no step. The skylights, the slots and the screen lie on the hall. The solar panels cover the area that is published, and no column stands in a hole over the stairs. Trains keep right, never jump, open their doors only at a stop, clear every platform, and use every track in half an hour. The wires hang over the middle of each track, under the beams and the walkway. The paint lies on roads and cycle paths. No kerb, sign, pole or bollard stands in the way of a car, a bicycle or a tram. Trees and platforms stand clear of the trams.

## Known issues

- The metro station and the bicycle park show in no view: the ground closes them on all sides. Only the metro's tunnels show, at the left and the right. Tom decides whether the ground opens (`stimming-9wkx`).
- The heights under the ground and those of the platforms come from the architects' section, good to about half a metre. The depth of the bicycle park and the way its ramp runs are guesses.
- The square is flat here, but for the slope beside the station. The real ground falls by 0.3 m on the square, and by 0.9 m at the west end of the Weena.
- The lamp posts of the map wait for the lamps.
- The trams and the buses wear the Flemish colours, and the metro has no colours of its own. The Rotterdam colours come from the Vehicles session.
- Cars wait for a tram in a row of up to eight.
- The metro shows only where the block cuts its tunnels.
- The solar panels show no cells, and the panels have no lines between them. The steel and the wood have no pattern of their own yet. All of it comes with the materials.
- The words and the clock are not on the front yet.
- The seven skylights show no light inside. The slots in the ceiling lie under them by guess.
- Under the roof on the side to the buses, the way the ceiling meets the eaves is a guess.
- The passage under the tracks and the metro are dark: no lamp stands yet.
- A tower stands south of the Weena at the left on the map. Its foot reaches 5 m into the block, and it is left out.
- From the left the office block is gone, so its place on the ground is bare.
- The new fast yellow train is not built.
- A train changes no track: no switch lies on the block's straight tracks.
- Two sidings at the back are empty.
- People walk through a row of bollards as if it were not there.
- Nobody uses the zebras east of the tram tracks, or the metro platforms.
- The page needs up to a second more to start, for the ways of the people.
- No favicon: `tools/favicons.mjs` launches a browser, so Tom runs it.

## History

| | |
|---|---|
| Epic | `stimming-1j4f`; plan and stages: `stimming-9wkx`; grey block: `stimming-7b46`; hall and glass roof: `stimming-22hb`; trains: `stimming-061y`; streets: `stimming-6fvw`; vehicles: `stimming-ng4f`; people: `stimming-kmq0` |
| Plans | In the bean |
| Version | None |
