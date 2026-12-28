<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub, Mechelen: Mechelen station (`transit/src/mechelen/`)

A place in Transit hub ([transit.md](transit.md)), next to Classic, Vancouver and Brussels. The Place tray in the bar (key P), or `?place=mechelen`.

## Idea

The railway station of Mechelen as it is planned for 2030, at true size. Twelve tracks lie under a roof of white waves. Below them are an open hall with a slanted road for buses, a level for bicycles, a road tunnel, and a car park with the bus station on its roof. The left face cuts through all of it.
On the city side lies the whole of Koning Albertplein with the houses round it. The block is 275 x 273 m. Behind it the town runs on for 90 m, and fades to the dark.
It is the fourth diorama on the shared kit. The block has its materials and colours. Trains run on all twelve tracks, buses use the bus station, cars drive in the tunnel, on the square and in the car park, and cyclists ride on three paths. About 420 people walk through it, board and get off. All eight stages are built (Tom, 2026-12-27: "Yes, finished", for now). The stages and the sources stand in bean `stimming-oz7v`.

## Rules

- What stands today comes from `bake/mechelen.py`. Never move a track, a platform or a house by hand.
- What the plan adds is a guess from the project's pictures and its brochure of 2017. It lives in `dims.ts`, in metres, with its test.
- The design pictures are to look at only. Never copy or trace them.
- No operator, shop or maker names, numbers or logos.
- Each stage is one look by Tom.

## Direction

Tom, 2026-12-26: "Maybe somewhere in Mechelen, Mechelen Station perhaps". The block is the "Station square"; the time is "no the finished one"; the first view is "Over the bus station"; the start is "now", beside Brussels.
Tom, 2026-12-26: "Yes, build it grey". "Good, build trains". "Yes, build the buses". "take more of the city square in front in the diorama as well". "Yes, build the cars". On the high-speed trains: "we'll get a uerostar or a thalys ride thru sometimes too". "Yes, build cyclists". "Yes, build people". Tom, 2026-12-27: "Yes, build materials and colours". "lets streetview the neighbourhood". "The real square". "Yes, lamps". "Yes, rain and day". "Yes, details". "Yes, bicycles". "Yes, signs". "Yes, fountain". "Yes, city behind".

## Controls

<!-- gen:bar -->
| Group | Holds |
|---|---|
| Choice | None |
| Actions | Place (P): the tray of places ([transit.md](transit.md), Places) |
| Slider | None |
| How to play | Drag, wheel or pinch, arrow keys, + and −, Home |
| Settings | Time of day (Slow day, Dawn, Morning rush, Noon, Afternoon, Golden hour, Dusk, Night), Weather (Dry, Light rain, Rain, Heavy rain), Look (Lively, Film), Detail (Low, Medium, High), Reset |
| Dev (`?dev`) | The toy's own group: Camera. The shared modules' groups: Daytime, Daylight, Weather, Wet ground, Puddle mirror, Block rain, Fountain, Block light, Traced shadows, Lamp shadows, Probe GI, Block surfaces, Vehicles, People, Colour grade, Film, Cutaway, Slow TV |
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
| `shared/conditions.js`, `daytime-fx.js` | The weather state and the hour |
| `shared/weather-fx.js`, `wetground-fx.js` | Dev rows and values of the rain and the wet ground |
| `shared/film-dev.js`, `fxrows.js`, `grade-fx.js`, `probegi-fx.js` | Dev rows and values |
| `shared/vehicles/index.js`, `sizes.js`, `vehicles-fx.js` | The trains `train`, `ic`, `double`, `hst`, `hstRed` and `hstBlue`, the buses `bus` and `bendy` in the livery `flemish`, their springs, traced reflections, Dev rows. The cars `hatch`, `estate`, `small`, `sedan`, `van` and `evhatch`. The bicycles `cityBike` and `farBike` |
| `shared/trafficsim.js` | The lines of the buses' ways, the drivers of buses and cars, the cyclists, the clock of the traffic lights |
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

As Transit hub (`docs/toys/transit.md`), with trains, buses, cars, bicycles, lamps and rain.
The roof is a sheet that follows a wave. The distance field knows it as flat boxes inside the sheet, one for each 2.65 m, so the kit needed no change.
The clear strips and walls are the kit's `pane`. They cast no shadow.
The surfaces are the shared ones (`shared/diorama/skin.ts`), with no change there. Each part has a tone, and `COLOURS` in `scene/grey.ts` gives the tone its colour here.

| Part | Surface |
|---|---|
| Roof | Pale metal on top, timber boards below, white arches |
| Hall | Boards of timber on the ceiling, white round columns, pale stone on the floor |
| Platforms | Pale slabs, a white line at each edge along a track, and a dark strip with ribs |
| Ground | Pale stone round the station, darker slabs in the town, asphalt on the roads, red asphalt on the cycle paths |
| Houses | One look for each house on the square and its streets, after Street View (April 2026): wall, floors, windows, roof and shop front (`houses.ts`) |
| Office | Timber walls, rows of windows, grass on the roof |

The colours follow the design pictures and photographs of today. They lie a step darker, or the noon sun burns them out.
Some windows are lit at dusk.
Nothing runs on past the left face: it is a clean cut. The town behind is cut there too. The houses and the office are the kit's back walls and sink when they are in the way.

## Trains

One train at a time on each track. Trains keep left (Tom, 2026-12-25): the odd tracks go to the right end, the even ones to the left. They run in at 15 m/s, stand about 40 to 50 s in the middle of the roof, and leave. The track is then empty for about 55 s.

| Tracks | Train |
|---|---|
| 1, 4, 6, 7, 9 | Belgian local train, three cars |
| 2, 3, 8, 10 | Belgian intercity: a locomotive and four coaches |
| 5 | Yellow train with two floors, three cars |
| 11, 12 | High-speed trains that pass at 28 m/s (100 km/h), with a local train that stops after each one. They take turns: a white and a red one of 200 m, and a blue one of 399 m, which is longer than the block |

The doors open on the platform's side. The left face cuts through a train too, so it shows the seats inside.
Which train uses which track, and all the seconds, are guesses. The high-speed trains slow down for nobody: the bypass allows 160 km/h later, says the project.
The trains follow the rails of the map, with the corners cut twice (`RAILS` in `dims.ts`). Each body of the red and the blue train stands on the two points of its own bogies (`place()` in `trains.ts`). The bodies of the red one share theirs.

## Tracks and wires

Each track has pale sleepers, one for each 62 cm, and its own overhead wire at 5.31 m over the rails, the height that the shared trains are made for.
A carrier wire holds the contact wire and sags between its supports. Under the roof, slim beams hang between the arches at the four low points. Outside it, one row of masts at each end stands on the platforms, with lattice beams from mast to mast.
`wires.ts` holds the places, and `scene/wires.ts` builds them. All places are guesses. The left face cuts the wires too.
The wires cast no shadow. The masts and the beams do.

## Buses

13 buses, three of them bendy buses, in the Flemish colours. About four come and go a minute, or three when many people cross. Each takes a free stop, stands about 45 s with its doors open to the kerb, and leaves. A bus that stops less than half a metre short of its mark opens its doors there.

- **In:** down the slanted road under the station from the city side, or along the trench from the right.
- **Round:** to the left end, back along the front, and into a stop with a bend to the left.
- **Out:** behind the stops to the right. One in three goes round the loop there, and back under the station.

Buses keep right, at up to 30 km/h here. They give way at three places: where the slanted road joins, at the end of the loop, and when they leave a stop. After 8 s the others let a bus out of its stop, as the law asks here, and into the lane at the end of the slanted road. A bus leaving its stop then looks for 22 m of free lane, enough for a bendy bus with 4 m to spare. The bus that joins claims the lane before it.
`lanes.ts` holds the 68 ways: two ends in, 17 stops, two ends out. No two ways cross. They only join and part.
For this the stops stand steeper and closer than in the first grey block, and the buses have a second lane by the station.
How many buses run, where they go and how long they stand are guesses.

## Cars

29 cars drive, and 112 shared cars stand in the front row of the car park. The rows behind have plain car shapes.

- **Tunnel:** 17 cars on four lanes, two each way, at up to 50 km/h.
- **Square:** 9 cars on five ways through the streets of today, at up to 31 km/h. Few, because the plan sends the cars through the tunnel.
- **Car park:** one car on each floor drives round at walking pace.

The crossroads by the pillar has traffic lights with three groups, one green at a time. Cars from the station street give way at two places.
A car follows the one ahead, stops at red, and never joins where another car is near (`transit/src/sight.ts`, which the buses and the cyclists share).
How many cars drive, the kinds, the paints, the seconds of the lights and the way round the car park are guesses.

## Cyclists

18 cyclists at most, at up to 19 km/h. They keep right and slow down for a bend.

- **Beside the slanted road:** from the city side under the station, then to the left end, between the station and the first bus lane.
- **Along the front:** the cycle highway from Antwerp to Brussels, which runs on this side.
- **To the bicycle level:** from the station street over the square, and down a ramp of 1 in 8 in the well. There they walk with the bicycle at the hand, and go in between the racks.

`paths.ts` holds the paths and the ten ways. The paths, the ramp and the number of cyclists are guesses. The project says only that cyclists use the slanted road, and that a level for bicycles lies under the hall.

### Parked bicycles

The racks under the hall have about 5,000 places, as the project plans, and four of five are taken. Two bicycles stand front to front, and every other one stands higher. Which places are taken is a guess.
They are the shared models: `cityBike` up to 24 m from the eye, and `farBike` up to 70 m, or 140 m from outside the left face. A row that the eye cannot see is not drawn (`modelFor` in `bikes.ts`), so the first view draws three rows of 27.
They show best from low on the left side, through the cut.

## People

About 420 people in the afternoon, and half of them on a phone. The shared crowd (`shared/diorama/crowd.ts`) moves them.

- **In and out:** the end of the station street, two ways from the town, two on the left side of the crossroads, the left end of the bus station, and the racks below.
- **Goals:** 12 tracks and 17 bus stops. They take the escalators, wait on the platform or at the stop, let others get off first, and board.
- **Below:** wide steps lead down the well to the bicycles.

24 crossings (`zebras.ts`): two over the slanted road, 18 in the bus station, and four over the streets on the city side. The last four are on the map.
Stops 9 to 15 have a crossing at the front only, because buses turn before their other end. People reach them over stop 8.
People look for a gap, and walk before a vehicle that stands. After 25 s the buses and cars that can stop with ease let them go. After 8 s they let the vehicles go again, and a vehicle has 4 s to start. A bus that leaves its stop goes first. No vehicle stops on a crossing in a queue. The rules are the shared ones of `transit/src/crossings.ts`. Cyclists brake for people, and after 4 s they go round them.
How many people there are, where they go and all the seconds are guesses.

## The square

The city square as it is today, with the parts of the plan by the station.

- **From the map:** the cycle paths beside the streets, four zebras, the largest bed, and the monument's place.
- **By eye, after Street View (April 2026):** the other beds with lavender, tall grass and shrubs, the trees with dark red leaves, boxes of rusty steel, three terraces with glass screens and sunshades, and the monument's parts.
- **Water jets:** 27 in three rows in the basin by the station, up to 2.6 m high, on the shared Fountain (`shared/diorama/fountain.ts`). The design picture shows jets. Their number, their height and the wave that runs over them are guesses.
- **Road paint:** lines along the middle of the streets, and a line at each traffic light.

`green.ts` holds the places, and `scene/square.ts` builds them. All trees are the shared ones (`shared/diorama/trees.ts`), also those by the station.

## The town behind

The houses and the streets run on for 90 m behind the block, and for 42 m past its right end. From half of that on they fade to the dark (`ways` in `scene/grey.ts`).

- **From the map:** the outlines and the heights of 73 houses (`TOWN` in `map.ts`), and the streets. Houses that crossed the edge of the block are whole now.
- **From the picture of heights:** 31 trees among them.
- **A guess:** the walls, the windows and the roofs (`townLook()` in `houses.ts`).

The cars and the cycle paths go on into the dark. `scene/houses.ts` builds these houses with the others, and `scene/town.ts` the ground and the trees. None of it is in the distance field, casts a shadow or meets a ray.

## Lamps

The posts come on at dusk, by the shared lamps (`shared/diorama/lamps.ts`). The strips on the ceilings burn by day too.

| Where | Lamp |
|---|---|
| Streets on the city side | Dark posts of 8 m with two heads, after Street View |
| Squares, and between the bus road and the street | Dark posts of 5 m with two heads |
| Platforms | White posts of 4.4 m with two heads, as under the roof that stands |
| Bus stops | One post on each of the 17 stops |
| Hall, bicycle level, short stop, tunnel, car park | Strips under the ceiling, as in the design picture of the hall |

`lamps.ts` holds the places, and `scene/lamps.ts` builds them. All places are guesses.
The strips light their rooms through the probes (`rooms` in `scene/light.ts`), so they need no lamp of their own on the lamps' grid.
The lamps shine down only. The timber under the roof gets the light that the platforms throw back.

## Signs

| Where | Sign |
|---|---|
| Platforms | The number of each track on the arm of five lamp posts, at the track's side, and dark screens on two |
| Hall | The track numbers before each escalator, the ways to the trains, the buses and the bicycles, and one big screen |
| Bus station | The number of each stop on its lamp post, and a pole with a timetable |
| Streets | The blue sign before each of the four crossings on the city side, a no entry sign for cars at the bus road, and the round blue sign at three ends of the cycle paths |

`signs.ts` holds the places, and the shared `../scene/boards.ts` draws them, as in Brussels. No sign has a name, a line number or a logo.
All places are guesses. The lines on the screens are not text, and they do not change. The signs have no light of their own at night.

## Rain

The rain, the wet ground and the puddles are the shared ones, with the picture from above (`COVER` in `scene/grey.ts`). So the hall, the platforms under the roof and the levels below stay dry, and rain falls into the open trench. The wind blows along the tracks. Its way is a guess.

## The day

The page opens with the slow day: an hour takes a minute, and the night goes faster, as in Transit hub. A choice in the Settings holds one hour.
`busy.ts` has the people and the traffic for each hour. All its numbers are guesses.

| Hour | People | Trains, buses, cars, cyclists |
|---|---|---|
| Night | About 30 | A fifth of the buses, cars and cyclists. A track stays empty for much longer |
| Noon | 400 | 85% |
| Rush hours | Up to 700 | All |

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail` from `shared/detail.js`, at the shell's caps |
| Slow-frame step | `detail` |
| Idle | The traffic runs until Slow TV sleeps. A hidden page stops |
| Reduced motion | A drag turns with no ease and no throw; the trains, the buses, the cars, the cyclists and the people stand still |
| Start-up | Shell default. A build error or a failed module shows the fail line |
| Measured | 2026-12-26, with nine trains: 0.54 million triangles, and 0.48 million more in the shadow map. A forced frame takes 34 ms in the first view and 49 ms close to the cut, at 2016 x 1504 pixels on a busy Mac. Not measured in a free run. With the buses: 0.68 million triangles, 21 ms for a forced frame in the first view at 1636 x 1660 pixels, and 0.1 ms for a step of the buses. With the cars: 1.1 million triangles, 21 ms for a forced frame in the first view at 1174 x 1191 pixels with or without the cars, and under 0.1 ms for a step of the cars or the cyclists. The crowd adds 0.4 ms for a step, and about 0.4 s at the start. With the town behind: about 90,000 triangles more, and 30 ms more to build the houses at the start. 19 ms for a forced frame in the first view at 1369 pixels wide. With the water jets: 11,000 triangles more, 12.2 ms for a forced frame close to them, with or without them. With the signs: no difference that shows in the first view, on a busy Mac. With the parked bicycles: 0.1 million triangles in the first view and up to 0.8 million close to the racks, 20 ms for a forced frame in the first view, with or without them. With the sleepers and the wires: about 26 ms for a forced frame. In the rain: 43 ms for a forced frame in the first view at 2016 x 1504 pixels, against 23 ms when dry. In the rush hour: 1.4 ms for a step of the crowd. With the lamps: 37 ms for a forced frame at dusk in the first view at 2016 x 1504 pixels. With the square and its trees: 2.1 million triangles with the shadow map, and 20 ms for a forced frame in the first view at 1369 x 1021 pixels. With materials: 1.84 million triangles with the shadow map, and 30 ms for a forced frame in the first view at 2016 x 1504 pixels. With the crowd: 17.5 ms for a forced frame in the first view at 1369 x 1021 pixels. With the blue train of 399 m on the block: 38 ms for a forced frame at 2016 x 1504 pixels |

## State and storage

| Key | Holds |
|---|---|
| `stimming.mechelen.*` | This place's settings and Dev row values |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| OpenStreetMap contributors: tracks, platforms, the Tangent, streets, the square's paving, the standing roof's ends | Data | ODbL 1.0 | `CREDITS.md` |
| Digitaal Vlaanderen: house outlines (GRB) and heights (height model II, 2013 to 2015) | Data | Modellicentie voor gratis hergebruik v1.0 | `CREDITS.md` |
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/mechelen.test.mjs`: twelve tracks cross the block, each with its platform beside it, and a train clears every platform. The roof has the length of the one that stands and clears a train. The levels, the tunnel, the stairs, the well, the 17 bus stops and the slanted road keep clear of each other. Everybody stands on a floor. Trains keep left, stop under the roof, never jump, open their doors only at a stop and to their own platform, keep their cars together, and clear every platform. Each way of a bus is one smooth line, clear of the trench, the well and the stairs. The buses keep moving, never touch, and open their doors only at their own stop. Each lane of a car is a gentle line on its own road, clear of houses and the pillar. The cars keep moving, stop at red and never touch. Lamp posts keep clear of streets, buses, trains and stairs. Trees, beds and terraces keep clear of streets, cycle paths and houses. The cycle paths keep clear of buses, cars, houses and stairs. The cyclists keep moving, never touch, and walk on the ramp. The wires hang over the middle of each track at the trains' own height, and the masts stand clear of trains and lamps. The racks have the plan's places, and each bicycle stands in one. Each track and each bus stop has its own number on its own side. The boards hang over the heads, and the road signs stand off the roads. The town behind stands clear of the block and of its streets, and cars come and go in the dark.
`tests/mechelen-people.test.mjs`: a way leads from each stop and gate to each other one. People have room at every crossing, stair and gate. They board trains and buses, nobody waits too long, and no bus or car meets them. The night is quiet, and the rush hours are the busiest.

## Known issues

- The hall, the levels, the slanted road, the squares, the bus station and the small office are guesses. No plan with measures was found.
- The wave's length, its low points and the feet of the arches are read from photographs. Only the height of 13 m is published.
- The map shows a building site at tracks 7 and 8. Track 7 and four platforms are moved or widened to fit the finished station.
- The city square mixes two times: the streets, the paving, the houses and the pillar as they are today, and the beds, the green place and the water by the station from the design picture.
- The ground is flat here. The real Arsenaal side lies about 0.5 m lower.
- No lamp shines up at the timber roof, as the real ones do.
- The light on the timber under the roof shows some dark patches from near.
- The houses' looks are read by eye from Street View, and nothing is copied. Which outline on the map belongs to which house in the picture is a match by eye too. The roofs' shapes and the houses behind the front rows are guesses. No shop has a name or a sign.
- From behind and from near, the cutaway opens the houses, and they are empty. The town behind does not show from there.
- No lamp, no person and no rain is in the town behind, and its houses throw no shadow. No picture of these houses was read: only their outlines and heights are real. The data has a gap at the far left corner.
- The wires run in the middle of the track. Real ones go a little to the left and the right. They are thicker than real ones, so that they show.
- People can walk through a mast, as through a lamp post on a platform.
- The local train, the intercity and the yellow train are the shared ones. The modern local train and a real Dutch intercity are not built.
- Nobody sits. Nobody goes to the car park or the short stop: they have no stairs yet.
- At the left end of the bicycle level, 24 people only stand. Nobody sits on a terrace.
- By the arch near the upper end of eight escalators, heads can touch the foot of the arch.
- A bus at the right end of the bus station can wait more than a minute with shut doors, when many others pass.
- The sun is right at noon only, as in Brussels. In the slow day it goes over the open side.
- Nobody has an umbrella, and nobody walks faster in the rain.
- No favicon: `tools/favicons.mjs` launches a browser, so Tom runs it.

- No car goes into or out of the car park, or into the tunnel from the square.
- The streets have no arrows and no edge lines. No cyclist rides on the cycle paths of the city side.

- In the rush hour somebody may wait for more than a minute at a crossing. The longest wait in twelve runs was 84 s.
- The jets run day and night, and nobody plays in them. The water of the basin mirrors nothing.
- No rider takes a parked bicycle or leaves one: the racks stay as they are.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-1j4f`; plan and stages: `stimming-oz7v` |
| Plans | In the bean |
| Version | None |
