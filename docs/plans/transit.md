# Transit hub: plan

Status: active · Bean: `stimming-vr8w` · Tom said yes on 2026-12-23

## Context

Tom, 2026-12-23: "much in the style of car park ehre -- I want a cros section of a transit hub -- busses and trams above -- a train nearby and a monorail overhead -- pedestrains everywhere -- a subway underneath -- same style of keen and neatly accurate pbr models".

Tom, 2026-12-23, on the first grey section: "little larger - x shaped -- subway". Read as: a larger block, and two subway lines that cross in an X.
Tom, 2026-12-23: "have a smart wall cutaway where the walls facing the camera cuta away so we have proper view of all thats going on".

Tom, 2026-12-23, on the second grey section: "pls use moer sensible spacing for all of the platforms -- subway a little deeper -- what other floros can we have here -- we want a main trai nstation -- and a road -- roads -- with busses -- and bloody fucking traffic".

Tom, 2026-12-23, on the moving traffic: "Lets get a big car intersection somehwere -- maybe three lanes etc -- this kind of looks a bit like richmng brighouse".

Tom, 2026-12-23, after the buses: "I'd like a roundabout on the other side of the big station and a huge bus / tram square there as well -- what we currently are looking at is thet backside of the station -- lets add 2 moer train tracks  and lets have the monorail out of the equation here". So the monorail is out, and the station has six tracks and three platforms. The station square is step 8.

The style reference is Robot car park (`carpark/`): a cutaway at night, real light on concrete and steel, a drag that turns the view.
Subway (`subway/`) is the inside of one carriage. Scramble crossing is a flat crowd from above. No toy shows a station.

Everything below that is not in Tom's words is a proposal. Tom corrects it.

## The moment

- A block of city, cut open at night. A main station, a street full of traffic and its lines share it, one above the other. The two subway lines cross in an X.
- Tap the subway. Its lights come down the tunnel, it brakes, the doors open.
- A crowd steps out and climbs through the section: escalator, concourse, escalator, street. It splits to the trams, the buses and the trains.
- The doors shut and the train pulls out. The last people reach their stops.

## The hand

| Gesture | Does |
|---|---|
| Tap a line with no vehicle at the stop | Calls its next vehicle |
| Tap a vehicle at its stop | Shuts the doors and sends it off |
| Drag | Turns the block all the way round, and tilts it. The walls that face the camera sink out of the way. A low view looks into the underground |
| Wheel, pinch | Zooms in at the pointer, to a fifth of the distance (Tom, 2026-12-24: "allow for closer zoom"), or out to 1.3 times |
| Keys | A number for each line. Left and right arrows: turn 30 degrees. Up and down arrows: tilt. Plus and minus: zoom. Home: the first view. R: Reset |

- A tap on a line that is already moving does nothing.
- Left alone, each line keeps a slow timetable of its own. `shared/slowtv.js` calms the toy, runs it out and stops the loop.
- No sound until Tom names a layer.

## Approaches

| Layout | For and against |
|---|---|
| **A. All lines side on** (Tom's yes) | Every vehicle shows its full side, as the cars do in Robot car park. People board towards the viewer. One lens holds it all |
| B. The subway crosses, end on | More like a real crossing of lines. The subway shows only its nose, and its crowd is hidden |
| C. A strip of 120 m that pans | Bigger people and longer trains. The whole hub never shows at once |

The rest of this plan is layout A, with the subway in an X (Tom, 2026-12-23).

## The section

![The section to scale](transit-section.svg)

The block is 116 m wide and 94 m deep, without the station square behind it. x runs along the lines, y is height over the street, z comes to the viewer. The left end is at x -56 and the right end at x 60. The front is at z 20.6 and the back at z -73.4.

| Level | Floor, y (m) | What stands there, front to back |
|---|---|---|
| Main station | +8.7 | On a viaduct: six tracks (z -25.2, -37.1, -41.6, -53.5, -58, -69.9) and three island platforms, each 8.5 m wide. An arched roof, 15 m high |
| Street | 0 | Pavement (5 m), a road of six lanes, an island (6 m), two tram tracks (z -11.95 and -15.25), a tram platform (5.3 m), then the station's street hall |
| Concourse | -5.4 | Ticket gates, kiosks, columns; 4.2 m clear |
| Subway A | -16.2 | Two tracks between two platforms (5.5 m each), turned 22 degrees: its right end lies back |
| Subway B | -22.2 | The same, turned the other way, under line A. The lines cross at z -10 |

- The road has three lanes each way and is 20.1 m wide. The kerb lane takes buses and right turns, the middle lane goes straight on, the inner lane turns left. No car turns right off the main road over the tram tracks.
- An avenue with three lanes each way and a median crosses the road at the left end (x -50 to -29). It runs under the station to the back, and out to the front. The crossroads has a crossing on each arm and lights on masts over the lanes. On the main road each way has a lane for the left turn only: arrows mark it, and a full line parts it from the lanes that go on. The kerb lane to the right also turns right.
- From the front, the avenue stops at the cut face, so that it does not hide the subway.
- The street hall is 5.85 m high. Two escalators from each platform come down into it.
- Both subway lines stand in one open hall, 17 m high. Line A runs over line B on piers.
- The road, the trams and the subway keep right. So the front bus and tram open their doors to the viewer. The trains keep left, as in Belgium (Tom, 2026-12-25: "trains keep left").
- The lines run on past the block: the road, the viaduct, each subway line in one round tube with both tracks. They end in the dark, so no vehicle appears or vanishes in the light.
- The subway hall, the concourse and the street hall have an outer wall on all four sides. A wall that faces the camera sinks to a low stub, and rises again when it no longer faces the camera. Each tube is open on the camera's side.
- The lines on the camera's side end near the block, so that they do not hide it.
- The cut faces show slab, joint, soil layers and pipes.
- A view of about 14.5 degrees shows the trains over the trams, and both subway lines under the concourse.

## The station square

Tom, 2026-12-23: "a roundabout on the other side of the big station and a huge bus / tram square there as well". Tom, 2026-12-23: "Good, plan the square", then "Build it". So the layout and the first view are his yes.
Tom, 2026-12-23: "We'd like some greenspaces and efficient epdestrian crossings etc -- perhaps an angular park with a grass patch and a knoll with flowers in the vorner". So the square is 11 m deeper than the first drawing, for the park.

![The station square to scale](transit-square.svg)

The block grows 62.6 m to the back, from z -73.4 to z -136. The square itself is 65 m wide.

| Strip, from the station out | z | Depth (m) |
|---|---|---|
| Station front: an entrance 34 m wide, and the first bus kerb | -73.4 to -83 | 9.6 |
| Bus road to the right: a stop lane and a lane to pass | -83 to -90 | 7 |
| Tram platform | -90 to -95 | 5 |
| Two tram tracks, at z -96.45 and -99.75 | -95 to -101.2 | 6.2 |
| Tram platform | -101.2 to -106.2 | 5 |
| Bus road to the left: a lane to pass and a stop lane | -106.2 to -113.2 | 7 |
| The second bus kerb and its stops | -113.2 to -118.8 | 5.6 |
| The park | -118.8 to -136 | 17.2 |

- **Roundabout:** 32 m across, two lanes, a green island 15 m across. Its middle is at x -39.5, z -98.1, on the avenue's axis. The avenue comes out from under the station and narrows to two lanes each way.
- **Arms:** cars use three: the avenue under the station, the avenue on to the back, and a road to the left. The fourth arm, to the right, is the square: buses only.
- **Buses:** six stops, three on each kerb: one for 18 m and two for 12 m. Each has its bay on the road, a shelter and a pole at the front door. Each stop has its own route with one bus. The buses to the right come from the left road. The buses to the left come from the right; two go out by the left road, and one goes round the ring, under the station and left at the crossroads. The first bay of each kerb lies in the stop lane; a bus for the other two passes it and swings in. One bus at a time swings in or pulls out at a kerb. A bus stands 38 s.
- **Trams:** a second line with one 32 m tram a track, and the same tram and wires as the first line. It comes from the right, stops at the square and turns off at the ring (Tom, 2026-12-23: "turn off at the roundabout" and "cross the street"; he chose "Under the station"). Then it runs under the tracks, crosses the main road with the avenue's green and leaves at the front. On the avenue it shares the inner lanes with the cars. The bends are 24 m and 22 m in radius.
- **Give way:** a car stops at the ring's edge while one that crosses its way comes round, and goes when the way is free. Cars from the left road go to the crossroads or on to the back. Cars from the back and from the main road leave by the left road.
- **Trams at the ring:** no lights (Tom, 2026-12-23: "roundabouts dont have" traffic lights). A tram has the right of way: the cars in its way wait at the ring's edge, the ring empties, and the tram goes through. Each track gets a tram about every three minutes, so the ring is open for more than half of the time.
- **Park:** straight paths run from crossing to crossing and cut the ground into angular lawns. The big grass patch rises to a seat wall at the bus stops. The knoll, 3 m high with flowers in drifts, stands in the corner at the avenue. Twelve trees. Grass on the roundabout's island, which the tram's bend cuts on one side, and between the two ways of the left road.
- **People:** the back wall of the street hall gets the entrance. Two crossings, at x -17 and x 39, join the station, both tram platforms and the plaza. A third, at x 7.75 between two bus bays, runs straight from the entrance to the platforms and to a park path. The left road has one too, at x -61. Buses wait for people; people wait for trams. The avenue gets a crossing on each side of the ring.
- **At a crossing:** a person steps on when each vehicle has gone or can stop with ease, and when no tram can come before the far side. No vehicle stands on a crossing: it waits before it until there is room behind it. While a vehicle waits, people keep the crossing for 4 s; then the vehicles have 9 s. The arms of the ring give way before their crossing.
- **Under the square:** soil. It goes when the camera looks from this side, so a low view shows the subway hall under the square.

### The view

From the front the station hides the square: at 14.5 degrees the sight line over the last train meets the ground at z -118.

- **First view:** from the square, over the roundabout, with the station behind it. It looks down 23 degrees.
- **Turning:** the look-at point slides towards the side that faces the camera. So each side keeps its present size on the screen, though the block is half as deep again.

### Steps

Each is one commit and one look by Tom:

1. The grey ground: square, roundabout, soil, entrance, the park, the crossings, and the view. Done. 
2. Cars on the left road, and the give-way rule. Done.
3. The second tram line, its wires, its right of way at the ring and its turn to the front. Done.
4. The buses and their stops. Done.
5. The people. Done.

The frame time comes first. The budget is 1.5 million triangles and 60 fps; with the real cars the scene has 1.2 to 1.35 million, shadows included, at 60 fps in the pane. Vehicles in the dark are not drawn. The inside, the bogies and the flat patches of a vehicle cast no shadow, and a small round corner has four edges.

## The trains, the switches and the shunting

Status: Tom said "Yes, build it" (2026-12-24). All eight steps are built. Bean: `stimming-walm`.

Tom, 2026-12-24: "lets redo the trains -- at least 2-4 varieties -- some IC, some IR -- we'll hav a HST come through as well -- its express and wont stop here -- can we hav some switches and shunting in the diorama as well -- we can extend it ever so slightly".

### Four kinds and a shunter

| Kind | Cars | Length | Does |
|---|---|---|---|
| IR | 3, one floor; the train of today, made again | 76 m | Stops, goes on |
| IR, two floors | 3, a cab at each end | 76 m | Stops, turns back over the switches |
| IC | A locomotive and 2 coaches; a third coach comes and goes | 71 or 98 m | Stops; the shunter works on it |
| HST | 8, a long nose at each end | 200 m | Passes at 22 m/s (80 km/h). Never stops |
| Shunter | One small locomotive | 9 m | Moves the IC's third coach at 1.5 m/s |

No operator or maker names or marks. The shapes and colours follow German and Belgian trains (Tom, 2026-12-24: "Lets base ourselves off of German/Belgian rolling stock pls"). The HST follows a German one; the one-floor IR and the IC follow Belgian ones. The two-floor IR wears Dutch yellow and blue, and the buses wear Flemish white, grey and yellow. The subway, the trams and about one bus in five wear the Brussels silver, gold and copper (Tom, 2026-12-25: "the trams are STIB as well"). The first two are from 2026-12-24 (Tom: "turn the double decker in NS colours", "the bussed and the trams in De Lijn colours"). The models belong in the shared vehicles module (Tom, 2026-12-24).

### The longer block

The block grew by 18 m at the right end: x 42 became 60. The square's last lawn grew with it. The platforms stay as they are. The crossroads and the square stay where they are. The street, the concourse and the subway hall run on into the new part, and the tubes start 18 m later.

### The switches, right of the platforms

| Part | From, to | Use |
|---|---|---|
| Crossover | Track 4 to track 5, x 42 to 80 | The two-floor IR comes in on track 5's line, goes over to track 4, and leaves straight on to the right |
| Siding | Off track 3 at x 44, to the middle between tracks 3 and 4 | The shunter and the spare coach stand here |

The curves have a radius of 80 m. A real one needs 190 m, and would not fit.
Built with blades, frogs, check rails, motors and wires. The blades move before a train comes, and a small signal shows the way.

### Who uses which track

The tracks lie in pairs: 1 and 2, 3 and 4, 5 and 6. In each pair the near one goes to the left.

| Track | Way | Trains |
|---|---|---|
| 1 | Left | IR |
| 2 | Right | HST only, about every 4 minutes. People stand back from the edge |
| 3 | Left | IC, with the shunting |
| 4 | Left in, right out | IR, two floors |
| 5 | Left | IC |
| 6 | Right | IR |

### The shunting, about 2 minutes

1. The IC stands on track 3 with three coaches.
2. The shunter comes out of the siding over the switch and stops at the last coach.
3. It couples, and draws the coach into the siding.
4. The switch goes back. The IC leaves with two coaches.
5. The next IC comes with two coaches, and the shunter puts the third one on.

A switch is free for one train at a time, as in the traffic at the crossroads. A test runs an hour: no train meets another, and none passes a switch that lies wrong.

### Steps

One bean, one commit and one look each.

1. The longer block, in grey. Built.
2. Tracks, switches and wires. Built.
3. The timetable. Built last, with the turn-back and the shunting. The IC on track 3 stops farther left, so its third coach ends short of the switch.
4. The IC and its locomotive. Built, with two coaches and a third that the shunter moves.
5. The HST. Built, and it passes on track 2.
6. The two-floor IR. Built. It turns back over the crossover.
7. The IR of today, made again. Built, on tracks 1 and 6.
8. The shunter. Built, after the Belgian green and yellow ones. It works from the siding.

The models of steps 4 to 8 stand in the shared vehicles module, one file a kind.

Risk: the budget is 1.5 million triangles, and the scene has up to 1.35 million. The HST has 8 cars. Only cars in the light are drawn, and the new models must cost less than the train of today.

## More floors

Tom, 2026-12-23: "what other floros can we have here". Tom, 2026-12-23, on this list: "None, move traffic". So none is built.

| Floor | Where | For and against |
|---|---|---|
| Car park | Behind the subway hall, z -36 to -57: five levels from -6.2 to -23, with a ramp from the avenue | Fills the empty back of the hall. The traffic gets a place to go |
| Shops | A gallery at -10.5 that hangs round the subway hall | More people in view. It must stay narrow, or it hides line A |
| Road tunnel | Under the road, in the concourse's front half | More traffic. It takes that half from the concourse |
| Bikes | A mezzanine in the street hall at +3 | Small and cheap. It shows only from the back and the left |
| Offices or a hotel | Over the station | Lit windows at night. It hides the arched roof |

## How people move

```mermaid
flowchart TB
  T1[Station platform 1, +8.7] <--> H[Street hall]
  T2[Station platform 2, +8.7] <--> H
  T3[Station platform 3, +8.7] <--> H
  H <--> C[Concourse -5.4]
  H <--> G[Tram platform at the station]
  I[Island: tram, bus] <--> C
  F[Pavement: bus] <--> C
  F <--> I
  C <--> A1[Subway A, near platform]
  C <--> A2[Subway A, far platform]
  C <--> B1[Subway B, near platform]
  A1 <--> B1
  C <--> B2[Subway B, far platform]
  A2 <--> B2
  F <--> X[Street, off the block]
```

- Two flights where the lines cross join subway A and B.
- Escalators run along x, so each one shows as a diagonal. A stair lies next to each. One glass lift joins the concourse and the island.
- Each person picks one goal: another line or the street. The route is a chain of short paths, worked out once.
- Speeds: 1.3 m/s on foot, 0.5 m/s on an escalator, 0.6 m/s on a stair. People wait at a door until others have left the vehicle.
- They keep apart by lanes and small offsets, not by a full crowd simulation.
- The lights run in four parts: the main road 20 s, its left turns 12 s, the avenue 16 s, its left turns 12 s. Each part ends with 3 s yellow and 2 s all red. Nobody drives in until the crossroads is empty of the other parts.
- A tram crosses the avenue with the main road's green. It waits before the avenue until the lights are green and the crossroads is empty; the other parts wait until it is across. A tram of the square crosses the main road with the avenue's green.
- Each platform track has its own vehicle: trams stand 16 s, trains 32 s, the subway 20 s, then they stay away for about as long.
- Cars queue at the lights, keep their gap and pull away one after the other. A car goes up to 13 m/s, pulls away at 2 m/s² and brakes at 2.4 m/s²; a bus does about half of that. Each slows before a bend. The nose dips on the brakes and the body leans out in a bend.
- First version: 800 flat silhouettes from `shared/figures.ts` (Tom, 2026-12-23: "add our placeholder / silhouette people that we have made for other toys"). About a quarter wait at a stop when the hub opens.
- Nobody crosses at the crossroads: no part of the lights leaves an arm free of turning cars. People go under the road, through the concourse. The front pavement left of the avenue has only passers-by.
- The timetable and the routes are pure modules with tests: nobody stands in a track, and every route ends.

## Vehicles, real sizes

Typical sizes for each kind of vehicle. No operator or maker names or marks.

| Vehicle | Length | Width | Height | Details that must be right |
|---|---|---|---|---|
| City bus | 12.0 | 2.55 | 3.0 | 5.9 wheelbase, 0.96 wheels, low floor at 0.33, three doors that swing in. White body, black window band, grey skirt, a leaning yellow block and yellow mirrors |
| Bendy bus | 18.0 | 2.55 | 3.0 | Two bodies, a bellows, three axles, four doors. Same front and paint as the city bus |
| Tram, 5 parts | 32.0 | 2.65 | 3.5 | 1.435 gauge, 0.6 wheels, low floor at 0.35, pantograph to a wire at 5.5. White body, black window band and doors, leaning yellow blocks |
| Sedan, hatchback, van | 4.7, 4.1, 4.9 | 1.82, 1.76, 1.95 | 1.45, 1.48, 1.96 | No real maker's shape. The far models of `shared/vehicles/`, with dark glass and no inside |
| Pickup, open and covered | 5.4 | 1.94 | 1.84 | Very rare: one of each |
| Train, 3 cars | 76.0 | 2.82 | 4.25 | 0.86 wheels, two bogies a car, floor at 0.78 over the rail and 1.2 over the bogies, two doors a car side, pantograph. Cream body, black window band, ochre doors |
| Subway, 3 cars | 52.6 | 2.70 | 3.6 | 0.85 wheels, floor at 1.05 over the rail, third rail, four doors a car side. Aluminium body, dark teal doors and cab |

All in metres. The windows show a lit inside with seats, poles and people.
Speeds are real or slower: a vehicle comes in at 8 to 12 m/s and brakes at 1 m/s². Doors take 2.5 s.

## The light

- Built (Tom, 2026-12-24: "lets GI and RT the shadow and light here"): bounced light from `shared/probegi.ts`, and sun shadows traced through a distance field of the block. The rest of this list is still to come.
- Built (Tom, 2026-12-24: "lets do ToD and perhaps weather"): six hours on `shared/daytime.js`, with lamps on the street, the square and the platforms. The afternoon is the default.
- Lamps that belong there: strips over the concourse and the subway, street lamps, a few shop fronts, the light inside each vehicle, headlights.
- The subway is cooler, the concourse warmer, the street mostly dark. The light comes from lamps on concrete, tile, steel and glass, never from glowing edges.
- A lit vehicle throws its window light on the platform as it passes.
- A light haze in the tunnel and the street, on `shared/fogvolume.js`, last.

## Shared parts

| Part | Use |
|---|---|
| `shared/surfaces-gl.ts` | Concrete, painted metal, steel, pavers |
| `shared/daytime.js`, `fogvolume.js`, `volnoise.ts`, `smoke.js` | Hour, haze |
| `shared/detail.js`, `slowtv.js`, `devrows.js` | Pixel ratio and slow-frame steps, sleep, Dev rows |
| `shared/vehicles/` | The cars and vans, and how they lean |
| `shared/figures.ts` | The placeholder crowd (step 3). It draws flat ink figures; the real people need volume and light |

Two parts do not exist yet, and other toys could use them. Each needs its own bean and Tom's yes when its step comes:

1. **People**: real 3D walkers, instanced, with the walk in the vertex shader. Proposed as `shared/people.ts`.
2. **Strip lamps**: many tube lamps for the price of a few. Robot car park has its own in `carpark/src/scene/lamps.ts`. A second toy means a shared module, not a copy.

## Stack and budget

- Scene: three.js 0.170, WebGL, TypeScript in `transit/src/`. No downloads.
- 60 fps on Tom's screen, never under 30. At most 250 draw calls and 1.5 million triangles.
- One merged mesh for each material of the building. One instanced mesh for each material of a vehicle kind. The crowd is one draw for each body type.
- One light casts shadows: the big boxes through the distance field, all else through the shadow map. People get a soft contact shadow.
- Slow-frame steps: pixel ratio, then haze size, then shadow rate, then the crowd.
- Reduced motion: no timetable, people stand. A tap shows the vehicle at its stop with no travel.
- A narrow stage keeps the middle 68 m in view.
- The toy's own files stay well under 2.5 MB. Size L.

## Name

Id `transit`, name "Transit hub". The Dutch name, the motto and the tier are Tom's. Start: the Lab, not Slate (Tom's yes, 2026-12-23).

## Files

| File | Holds |
|---|---|
| `transit/index.html`, `tsconfig.json` | The page and the 0.170 importmap |
| `src/main.ts`, `setup.ts`, `state.ts`, `loop.ts`, `view.ts`, `input.ts` | Boot, renderer, loop, camera, hand |
| `src/dims.ts` | Every size in this plan, once (pure) |
| `src/rail.ts` | The timetable and each vehicle's run (pure, tested) |
| `src/routes.ts`, `src/crowd.ts` | The floors and ways, and the people on them (pure, tested) |
| `src/scene/` | One module for each level, the light, the haze. The vehicles come from `shared/vehicles/`; `vehicles.ts` adds the block's fade |
| `src/ui/bar.ts` | The bar, Settings and Dev rows, the camera's point of view first |

Also `docs/toys/transit.md`, `src/README.md`, `tests/transit-*.test.mjs`, and one entry in `toys.json`.

## Build order

Each step is one child bean, one commit and one look by Tom. The next step waits for his word.

1. **Grey section.** Page, bar, camera, drag, all levels in grey at true size, the walls that open, and grey vehicles that stand still.
2. **Lines and traffic.** First the road traffic: cars, vans and buses drive, queue at the lights and stop. Then the grey trams, trains and subway run; tap and timetable work.
3. **Crowd.** Flat silhouettes on their routes, escalators included.
4. **Subway train.**
5. **Bus,** then the bendy bus.
6. **Tram,** with overhead wires for the trams and the trains (Tom, 2026-12-23: "simple yet clean catenaries").
7. **Train,** then the cars and vans. Done.
8. **Station square,** behind the station: a roundabout, and a large square for buses and trams (it takes the place of the monorail). Five steps, in "The station square".
9. **People,** for real.
10. **Building,** one level at a time: the subway, the concourse, the street, the station square, then the cut faces.
11. **Fittings,** one kind at a time: escalators and stairs, lift, gates, shelters, signs.
12. **Light,** one part at a time: night and strips, street lamps, vehicle light, headlights.
13. **Haze.**
14. **Hardening.** Reduced motion, hidden tab, sleep, three pane sizes, frame time, console.
15. **Toy doc and Lab tile.** The tile is a menu change: its own bean and Tom's yes.
