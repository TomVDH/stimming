<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub, Waterfront: Vancouver Waterfront station (`transit/src/waterfront/`)

A place in Transit hub ([transit.md](transit.md)), next to Classic, Vancouver, Brussels and Mechelen. Pick it in the Place tray, or open `?place=waterfront`.

## Idea

A block of 210 by 455 m from Cordova Street to 150 m past the ferry pier, at true size and true to the map. The street and the old station stand on a shelf. The metro, the commuter train and a freight yard lie 9 m under it. A covered walkway crosses the tracks to a floating pier with two ferries. The left face cuts through the metro's platform.
It is the fifth diorama on the shared kit, and the only one with water. The block stands in plain grey. The water of the harbour moves, a ferry comes and goes, the trains run, cars and trolleybuses drive, and people walk, cross, board and get off. The stages and the sources stand in bean `stimming-yjbi`.

## Rules

- What comes from the map comes from `bake/waterfront.py`. Never move a street, a track or a house by hand.
- Every other level lives in `dims.ts`, in metres, with its test.
- No operator, shop or maker names, numbers or logos. The newest ferry carries a real artwork: never copy it.
- Each stage is one look by Tom.

## Direction

Tom, 2026-12-27: "Waterfront first". The block is "Station, trains, ferry"; the first view is "City to harbour"; the commuter train runs at its "Real times of day"; harbour water with a mirror in the shared kit: "Yes, add it".
Tom, 2026-12-27: "Yes, build it grey". "Good, build the water". "Good, build the ferry". "Good, build the trains". "Add the ferry's wake". "Good, build the street".
Tom, 2026-12-28: "Good, build stage 6". Its steps are lamps, materials, the old station's fronts, its hall, and trees; each is one look by Tom.
Tom, 2026-12-27, on the first view: "gotta zoom out a little towards the water too". Then: "need more water so we can sea more eabus". So the block has 130 m more harbour, and the first view stands back far enough to show it all.

## Controls

| Gesture | Does |
|---|---|
| Click or tap | Nothing |
| Drag | Turns and tilts the block |
| Keys | Arrows turn and tilt, + and − zoom, Home goes back |
| Wheel, pinch | Zooms in at the pointer, or out to the whole block |

The Settings and the Dev rows are those of every place (`transit/src/bar.ts`). The Dev sheet has two more groups: Block water, and Ferry. Its row "Seconds from its stop" brings a ferry at once.

## Render pipeline

As Transit hub (`docs/toys/transit.md`).
The lamps (`lamps.ts`, `stimming-jr32`) are the kit's. A lamp hangs from each street pole of the map. Posts stand beside the harbour road, in the yard, in the car parks and on the plaza. Battens hang under the roofs of both platforms, the hall, the walkway and the pier, and between the columns of the old station's front. People and vehicles throw shadows in their light, and the harbour mirrors them. The grid of their light (`scene/light.ts`) starts at a height that puts its layers just over the thin roofs; at another height the light leaks through them.
The trains (`trains.ts`, `stimming-xys4`): two SkyTrains of four cars (the shared `metro`) come in on the south track, let people off, go on to the tail behind the station, and come back over the switch to the north track. A train comes about every 80 seconds. The commuter train is the shared `commuter` (`stimming-nstn`), and follows the hour: from 6:18 to 9:12 and from 15:36 to 18:36 trains come and go on both tracks; at other hours one stands with its doors shut. In the yard stand the shared freight cars, and a locomotive pushes a few of them in and pulls them out at 2.2 m/s. The standing wagons cast their shadow as boxes of the distance field.
The SkyTrain stops with a joint of two cars at the block's edge. A half car past the edge would throw its shadow on the cut face.
The street (`stimming-hhc3`): Cordova Street has two lanes each way, and Seymour Street comes in with four lanes of one way, as on the map (`lanes.ts`). The lights at their corner give 30 s to each street in turn, and people cross with their green on the three crossings of the map; who turns gives way to them (`traffic.ts`). The cars are the shared ones, in the mix of Commercial–Broadway, with 6 to 25 on the road by the hour, the harbour road's too. Drivers see each other as in Mechelen (`../sight.ts`).
Trolleybuses, short and long, come up Seymour Street or along Cordova Street, stop for 16 s at one of the two stops of the map, and go on to the west. Others go to the east and do not stop. The wires hang between the city's own street poles (`wires.ts`, on `../trolley.ts`), and each bus's poles reach its line (`../scene/coaches.ts`).
The people (`people.ts`, `floors.ts`) are the kit's crowd on nine floors: the pavements with the plaza, the hall with the walkway, both platforms, the pier, and two rooms out of sight. They go into the old station at its three doors and come out in the hall. They board the buses, the SkyTrain, the ferry, and in the afternoon the commuter train; in the morning that train brings people. From 25 people at night to about 550 in the rush hours.
101 parked cars stand in the car parks of the map, with their lamps off (`parking.ts`).
The street slopes, and its height comes from a grid of the city's contours. Roads are cut along the grid's own faces, so they never sink into it.
Every side of the block is a clean cut. The two towers on the city side are the kit's front walls: they sink when the view comes over them.
The harbour is the kit's Block water (`shared/diorama/water.ts`, `stimming-ce24`): the lake's waves of `shared/water.js`, rain rings, sun glitter, and a true mirror. The weather sets the waves through `shared/system-seastate.ts`.
The mirror is a second view of the scene from under the water, at half the size. It draws at Medium and High detail, in every second frame while the water moves. At Low detail the water mirrors the sky only.
Two ferries (`shared/vehicles/ferry.ts`, `stimming-ei9u`) float on it. Their paint, glass, alloy and deck are the shared PBR surfaces of a ship (`shared/vehicles/marine.ts`, `stimming-t4r8`). They mirror a sky with clouds and a dark shore, baked once, and rain makes them wet. One comes every 15 minutes of running time, and the first lies in its dock 84 seconds after the page opens. It comes in at 5 m/s from the back of the block, turns towards its dock on a wide bend, slows down over 180 m, and stays 3 minutes and a half. Its way in and its way out each show for about 75 seconds. People leave on the outer side, then others board from the middle. The pier's roof reaches over the docks, but its posts and its glass stand clear of the ferry. It leaves with its other end first, and its red and green lamps change sides. The spare one rests in the other dock (`ferry.ts`, `stimming-c54f`). The ferry leaves a wake (`shared/diorama/wake.ts`, `stimming-hrqc`): two bands of white water that close to one, the V of its waves, and a smooth lane. `trailAt()` tells the water where the ferry was in the last 88 seconds, from the timetable alone.
In the rain the streets have their own mirror at the height of Cordova Street. The yard lies lower, so it mirrors only the sky.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail` from `shared/detail.js`, at the shell's caps |
| Slow-frame step | `detail` |
| Idle | The place opens in the running day, at 16:08. The water, the ferries, the trains, the traffic and the people run until Slow TV sleeps. A hidden page stops |
| Reduced motion | A drag turns with no ease and no throw, and the water stands still. Both ferries lie in their docks, and the trains, the traffic and the people stand |
| Measured | 2026-12-27, a busy Mac, 1087 by 1287 pixels, Medium detail: a forced frame takes about 15.5 ms with the mirror and 11.5 ms without it in the first view, and about 14 and 11.5 ms close to the water. A running scene draws the mirror in every second frame. Not measured in a free run or on a phone. The two ferries add 4 draw calls and about 30,000 triangles to a view, with no cost that shows over the noise: 20.3 ms with them and 21.6 ms without, the fifth lowest of 40 forced frames each. With the PBR surfaces, one ferry close to the camera adds about 0.4 to 1.4 ms to a forced frame of 37 ms at 1008 by 752. With all the trains, wagons and ferries a forced frame takes 11.5 ms, and 5.7 ms without them, in the first view at 1008 by 752 (the third lowest of 20 each); their script takes 0.05 ms. The wake adds about 0.5 ms to a forced frame while the ferry sails, and nothing at other times. 2026-12-28, a very busy Mac, 1008 by 752: the traffic and the people add no cost that shows over the noise, 20.9 ms with them and 20.8 ms without in the first view, 23.6 and 23.8 ms close to the street (the third lowest of 14 each). Their script takes about 0.2 to 0.4 ms. The shadows of people and vehicles in the lamps' light add no cost that shows over the noise: 54.4 ms with them and 55 ms without at night close to the street, while other work kept the Mac very busy (the third lowest of 12 each, 603 by 617) |

## State and storage

| Key | Holds |
|---|---|
| `stimming.waterfront.*` | This place's settings and Dev row values |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| OpenStreetMap contributors: streets, tracks, platforms, houses, walkway, pier, shore | Data | ODbL 1.0 | `CREDITS.md` |
| City of Vancouver open data: 1-metre contours, street poles, street trees, roof heights | Data | Open Government Licence - Vancouver | `CREDITS.md` |
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/waterfront.test.mjs`: the block has its planned size, the levels lie in order, the street has no step, and the wall behind it clears every track. A train clears both platforms, the plaza, the hall and the walkway. The walkway's feet stand off the tracks and the road. A ferry fits in each dock, comes on time without a jump, leaves its wake where it was, opens its doors only in the dock, and sails clear of the pier and the spare one. The SkyTrains run without a jump and never meet, and turn on tracks that lie on the block. Each train stands beside its platform, opens its doors only there, and follows the hour. The yard's locomotive stays at walking speed. `tests/waterfront-street.test.mjs`: each lane lies on the road, one street has green at a time, and in ten minutes of traffic nobody drives into another and each bus stops. A wire hangs over each lane of the trolleybuses. Each way of the people stays on its floor and joins all gates. People board the buses, both trains and the ferry, and nobody walks over the ferry. Each lamp post stands clear of roads, tracks, bays and trees, and each lamp under a roof leaves room for people. `tests/trolley.test.mjs` holds the wires and the poles of any place. The kit's test (`tests/diorama.test.mjs`) holds that the water has no copy of the lake's functions.

## Known issues

- The heights of the platforms are guesses. So are the ferry's heights, its doors' places, and the ledges on both sides of a dock.
- The pier's deck lies 1.75 m over the water, level with the ferry's floor. The roof survey gives 3.3 m.
- The contours are from 2002. The map does not give the plaza's and the hall's exact heights.
- The two towers on the city side are plain blocks. The height of the taller one comes from its number of storeys.
- The far left corner of the harbour leaves out the end of Canada Place, which stands there on the map: about 56 by 85 m.
- Past `QUAY` in `dims.ts` the distance field, the probes and the shadow map end: only open water and a ferry lie there. A ferry has no sharp shadow on itself there.
- A ferry that crosses the block's edge shows its inside, as every cut does.
- The times of the lights, the number of cars, buses and people, the rows of the car parks and the doors of the old station are guesses. The old station has no room inside yet.
- The road markings are guesses. The lane beside the station is used by buses alone.
- The lines of Seymour Street wait at the block's front edge, so a bus there shows its cut inside.
- People do not hurry before a ferry: they come at all times, and wait on the pier.
- The SkyTrain's times, the commuter train's standing times and the yard's work are guesses. A SkyTrain that runs in shows its shadow on the cut face for a moment.
- In a storm the reflections near a ferry break into patches with a dark rim, seen close.
- The harbour has no tide. The wake passes under the pier and does not break on the shore.
- The water's edge is hard: no foam and no wet stone lie along the shore.
- Only the places of the street lamps are on the map. All other lamps are guesses.
- No house has lit windows yet.

## History

| | |
|---|---|
| Epic | `stimming-1j4f`; plan and stages: `stimming-yjbi`; grey block: `stimming-y4fg` |
| Plans | In the bean |
| Version | None |
