<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub (`transit/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet |
| Motto | None yet |
| Shelf | Lab, tag "Stimmings Lab" |
| Stage | None |
| Series | None |
| Accent | `oklch(0.78 0.09 220)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Places

The toy has several places, and only the chosen one loads: Classic, the Belgian hub below, which opens first; Cmml-Bdwy, the block round Commercial–Broadway station ([transit-vancouver.md](transit-vancouver.md)); Brussels, the north end of Brussels-Midi ([transit-brussels.md](transit-brussels.md)); Mechelen, its station as planned for 2030 ([transit-mechelen.md](transit-mechelen.md)), with materials, lamps, rain and a slow day; Waterfront, Vancouver's old station and its harbour ([transit-waterfront.md](transit-waterfront.md)); and, still in plain grey, Antwerp, Centraal station and its square ([transit-antwerp.md](transit-antwerp.md)), and Cologne, the main station and the cathedral ([transit-cologne.md](transit-cologne.md)).
Antwerp is one more: Centraal station and Koningin Astridplein, still in plain grey ([transit-antwerp.md](transit-antwerp.md)). `?place=antwerp` opens it; it is a trial place, so the tray leaves it out until Tom wants it there.
Rotterdam is a trial for now: Rotterdam Centraal, still in plain grey ([transit-rotterdam.md](transit-rotterdam.md)). Only `?place=rotterdam` opens it.
Tom, 2026-12-25, on Commercial–Broadway: "its part of the traffic junction one". 2026-12-26: "One toy, pick a place".
The first place was called Belgium until 2026-12-26, when Tom chose "Classic" for it. Its id stays `belgium`. Commercial–Broadway was called Vancouver until 2026-12-27, when Tom named it "Cmml-Bdwy", because two more places are in Vancouver. Its id stays `vancouver`.
The Place tray in the bar (key P) shows them all, each with its own icon (Tom, 2026-12-27: "we want icons for all of them in an object tray"). A pick fades the picture out, shows a card with the place's icon and a load line, and fades the new picture in; the intro does not play again. `?place=<id>` opens one directly; the ids stand in `src/place.ts`. A trial place opens by its address only: the Drive, one long street in plain grey, at `?place=drive` ([transit-drive.md](transit-drive.md)). Each place keeps its own hour, weather and Dev values.

All places start from the same picture values: tone curve, film, bounced light, wet streets, window tint and traced reflections. They stand once, as `HUB` in `shared/fx-presets.js`; a place adds only what is its own, such as the dark night of Commercial–Broadway (Tom, 2026-12-27: "Go by which one has the msot complete, well wired, granular and as per our stndrds, settings"). `tests/transit-picture.test.mjs` keeps them the same.
A place's bar shows the vehicle rows that work there, from `VEHICLE_ROWS` in `src/bar.ts`.

## Idea

A block of city, cut open: a main station with six tracks on a viaduct, a road full of traffic, a crossroads with three lanes each way, trams, and a concourse at the bottom. Two subway lines in an X are built, but out for now: `SUBWAY` in `dims.ts` brings them back (Tom, 2026-12-25: "take off the subway out of this one for now"). Behind the station lies a bus and tram square with a roundabout and a small park.
Plan: [transit.md](../plans/transit.md). Step 8 of 15: the whole block at true size, with gentle materials. The cars and vans are the shared ones, in five kinds: large and small hatchbacks, which are the most common, then estates, vans and sedans. Three pages in 10 also have the shared rare car, a close-up compact sedan with its own lamps and indicators (`V.rare`; `?rare` in the address always has it). It turns left at the junction and never waits in the dark. Two pickups drive among them, one open and one covered (Tom, 2026-12-24: "some pick ups -- very rare"). Each has its own paint, wheels that turn, springs, headlamps and brake lamps. The buses have their real models: a city bus of 12 m with three doors and a bendy bus of 18 m with four, with seats, a driver and riders. About one bus in five comes in the Brussels colours, silver with a copper skirt; the others are Flemish. The trams have theirs, in Brussels silver and gold: 32 m in five parts, with a low floor, six doors a side and a pantograph. The IC on tracks 3 and 5 is a light grey locomotive with two coaches, 72 m long, like the Belgian ones: a yellow frame round the windscreen, dark ribbed flanks, red coach doors, and a blue band with a red line. The HST is white, like the German ones, with a dark window band, one red line and an oval windscreen in a long nose. It has eight cars and is 200 m long. It passes on track 2 at 22 m/s about every 4 minutes and never stops, so nobody waits for it. The two-floor IR runs on track 4: yellow, with blue round the windows and a grey roof, like the Dutch double-deckers, and people ride on both floors. The one-floor IR on tracks 1 and 6 looks Belgian: light grey, with a yellow front, red doors and a blue foot. At each visit of the IC to track 3, a small green and yellow shunter comes out of the siding over the switch. It takes the third coach off, or puts it back on. The two-floor IR changes its driver's end on track 4, and leaves to the right over the crossover. The blades move before a train comes, and four small signals show the way. Both IRs have three cars of 25 m, a cab at each end, two doors a car side that open at the platform, a low floor between the bogies, a lit inside with seats and riders, and a pantograph. Overhead wires hang over the tram and train tracks. The subway trains have theirs: three cars with cabs, open gangways, bogies, a lit inside and doors that open at the platform. The road traffic, trams, trains and subway run. Silhouette people walk, ride the escalators, wait, board and get off. The square has its ground, its crossings and an angular park with a flower knoll: cars drive round the roundabout, use the left road both ways and give way to the ring. A second tram line stops at the square, turns off at the roundabout, runs under the station and crosses the main road to the front. The cars at the ring give way to it. Buses use its six stops. People cross to its platforms and stops, wait, board and get off; vehicles stop for them at the crossings, and people wait for the trams. A tap does nothing yet.

## Rules

- Every size lives in `src/dims.ts`, in metres, with its test. No other module holds a level or a line.
- The walls that face the camera open; the others stand (Tom, 2026-12-23: "a smart wall cutaway").
- An outer wall goes in through `into('front' | 'back' | 'left' | 'right')`, so that it opens.
- Each step of the plan is one commit and one look by Tom.
- No operator or maker names, numbers or logos on a vehicle. Colours may follow a real livery (Tom, 2026-12-24).

## Direction

Tom, 2026-12-23: "much in the style of car park", "pedestrains everywhere", "same style of keen and neatly accurate pbr models".
Tom, 2026-12-23: "little larger - x shaped -- subway".
Tom, 2026-12-23: "more sensible spacing for all of the platforms", "subway a little deeper", "a main train station", "roads -- with busses" and traffic.
Tom, 2026-12-23, on extra floors: "None, move traffic".
Tom, 2026-12-23: "Lets get a big car intersection somehwere -- maybe three lanes etc -- this kind of looks a bit like richmng brighouse".
Tom, 2026-12-23: "Move the trains".
Tom, 2026-12-23: "add our placeholder / silhouette people that we have made for other toys".
Tom, 2026-12-23: "Real subway train".
Tom, 2026-12-23: "Build the buses".
Tom, 2026-12-24: "allow for closer zoom".
Tom, 2026-12-24: "i'd like to have the intersection to have turning lanes for the paralell axeis to the station".
Tom, 2026-12-23: "zoom out a little to extend PoV -- but not much", "angle down so we can look at underground better". PBR, time of day and weather are for later.
Tom, 2026-12-23: "a roundabout on the other side of the big station and a huge bus / tram square there as well", "what we currently are looking at is" the back of the station, "add 2" more "train tracks", "have the monorail out of the equation here".
Tom, 2026-12-23: "Good, build the cars".
Tom, 2026-12-23: "Build the train".
Tom, 2026-12-23, on the square's layout and a first view from its side: "Build it".
Tom, 2026-12-23: "some greenspaces and efficient" pedestrian "crossings", "perhaps an angular park with a grass patch and a knoll with flowers in the" corner.
Tom, 2026-12-23: "Good, build the tram".
Tom, 2026-12-23: "simple yet clean catenaries by the station and for the tram".
Tom, 2026-12-24: "lets GI and RT the shadow and light here".
Tom, 2026-12-24: "increase distance before camera gets cut off the geometry". The lines keep their full light over half of their way out. The lines on the camera's side stay long until the view tilts down to the underground.
Tom, 2026-12-24: "camera cuts off too close cant see diorama". The camera goes out to twice the distance, and a square window shows the whole block.
Tom, 2026-12-24: "lets start to pbr gently every single object in the scene". The block has materials now. Its tones stay close to the grey that he approved. Time of day and weather are for later.

Tom, 2026-12-24, on the switches and the shunting: "we can extend it ever so slightly". The block is 18 m longer at the right end.

The front pavement has a red cycle path. It crosses the avenue on red, between white squares, beside the people's crossing. A ramp leads from it down to a bike park in the concourse, front right: four racks on two levels, with about 380 bicycles behind a glass fence. Over 80 m from the eye they are a simple model, and the puddles' mirror leaves them out. People keep off the path and out of the park.

Tom, 2026-12-25: "add cyclists". They ride both ways on the path, 3 at night and up to 24 in the rush hours. They cross the avenue with the people's green, and the cars that turn right give way to them. Some go into the park, and some come out: they push the bicycle on the ramp. A rider is the shared silhouette on the shared bicycle.

The street's pavements have small grey concrete tiles of 30 cm. From afar they turn to one even tone, so they do not flicker. The station and the underground keep their big slabs. Each pavement ends in a pale concrete curb of 1 m pieces, with a gutter band beside it on the road.

Each bus stop and tram platform has a yellow pole with a white plate, coloured line fields and a timetable. Grey street lamps stand along the front pavement and the left road, and low ones in the park. Black bollards with a white band keep the cars off the corners.

A white safety line and a band of ribbed tiles run round each train platform. The line lies farther in where the express passes. Blue signs with the tracks' numbers, 1 to 6 from the front, hang from the lamp posts. A round clock in the middle of each platform shows the toy's hour.

The main road has a bus lane each way, in the kerb lane: to the right from the junction on, and to the left up to its stop line. A thick dashed line parts it, BUS stands on the road, and a blue sign stands beside it. Only buses use it, so cars from the avenue turn into the middle lane.

Tom, 2026-12-25: "trains keep left". The trams and the subway keep right.

Tom, 2026-12-23: the tram must "turn off at the roundabout" and "cross the street"; its way is "Under the station". Roundabouts have no traffic lights.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | Place (P): the tray of places ([transit.md](transit.md), Places) |
| Slider | None |
| How to play | Drag, wheel or pinch, arrows, plus and minus, Home |
| Settings | Weather: dry, light rain, rain, heavy rain (Tom, 2026-12-24: "Rain, wet streets"). Time of day: slow day (the default: it runs by itself from the afternoon on), dawn, morning rush, noon, afternoon, golden hour, dusk, night (Tom, 2026-12-24: "lets do ToD"). Look: Lively, or Film at 30 frames a second with a light blend and grain (Tom, 2026-12-24: "film mode too"); the intro always plays in Film. Detail: Low, Medium or High, in place of the GI switch and the site's Quality (Tom, 2026-12-27: "we should have ssr for low and medium detail etc"). High has bounced light, traced shadows and traced reflections. Medium has a soft light worked out once, the shadow map, and reflections from the picture itself (SSR). Low has the same with fewer rays and pixels. Medium and High have contact shade (HBAO). A new visitor starts at Medium. Reset (the square again) Advanced graphics: Global illumination, Ambient occlusion, Ray tracing and Screen reflections, each on or off; Detail sets them all (Tom, 2026-12-27: "ensure that RTX / GI / SSAO are separate settings under advanced graphics") |
| Dev (`?dev`) | The toy's own group: Camera. The shared modules' groups: Daytime (hour), Daylight, Weather (storm), Block light, Traced shadows, Probe GI, Cutaway, Block surfaces, Wet ground, Puddle mirror, Block rain, Vehicles, People, Colour grade, Film, Traffic sim, Slow TV. They stand in this order: the hour and the weather, the light, what it falls on, the picture, how it runs. The camera's limits have no rows (Tom, 2026-12-24: "Yes, clean it up") |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing yet |
| Drag | Across: turns the block, the stage width is half a turn; a release throws it on a little. Up or down: tilts from 1 to 34 degrees; a low view sinks and looks into the concourse |
| Keys | Left and right arrows: turn 30 degrees. Up and down arrows: tilt 6 degrees. Plus and minus: zoom. Home: the first view again |
| Wheel, pinch | Zooms in at the pointer, to a fifth of the distance, or out to twice. On the way out the view returns to the block |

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
| `shared/stim.js` | `initPage`, `onReducedChange`, `pageReady`, `reduced`, `stage`, `whenVisible` |
| `shared/detail.js` | `detail`: the pixel ratio and the slow-frame steps |
| `shared/intro.js` | `intro` |
| `shared/trafficsim.js` | Paths, lanes that paths share, lights, and the drivers; Dev group "Traffic sim" |
| `shared/probegi.js`, `probegi-fx.js`, `gl.js` | `makeProbeGI`, `PROBEGI_FX`, `linked`: the bounced light; Dev group "Probe GI" |
| `shared/diorama/` | The kit under all of it: parts, cutaway, surfaces, light, rays, rain, camera, day, loop, crowd. Guide: `docs/guides/diorama.md` |
| `shared/surfaces-gl.js` | `makeSurfacesGL`: the relief tiles, concrete, pavers, painted metal and steel |
| `shared/fxrows.js` | `fxRows`: the Dev rows of a shared effect |
| `shared/figures.js` | `FIG_CARD_VS`, `FIG_GLSL`, `figureCards`: the people |
| `shared/film-gl.js`, `film.js`, `film-dev.js` | `makeFilm`, `filmClock`, `filmRows`: the film look; Dev groups "Lens" and "Film" |
| `shared/daytime.js`, `daytime-fx.js`, `system-skyweather.js` | `dayClock`, `dayAt`, `makeSkyWeather`: the hour and its signals; Dev group "Daytime" |
| `shared/conditions.js`, `weather-fx.js`, `precipfield.js`, `wetground.js`, `water.js` | The weather state, the drops, the wet ground and the rings in its puddles; Dev groups "Weather" and "Wet ground" |
| `shared/vehicles/index.js` | `makeVehicles`, `plainRoom`: all the vehicles, from cars to trains; Dev groups "Vehicles: Look" and "Vehicles: Car springs" |
| `shared/vehicles/sizes.js` | `BUS`, `LONG`, `TRAINS`, `GAUGE`: the vehicles' sizes |
| `shared/vehicles/vehicles-fx.js` | `VEHICLES_FX`: the vehicles' Dev rows |
| `shared/vehicles/springs.js` | `makeSway`, `stepSway`: how a car's or a bus's body leans; `hangSway`: the bendy bus's joint |
| `shared/slowtv.js` | `slowTV`: the run-out and the sleep; no calm phase |
<!-- /gen:shared -->

Local copies of shared code: none.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 134 | The page |
| `src/main.ts` | 10 | The start: it loads the chosen place |
| `src/place.ts` | 27 | Which place opens, and the Place setting |
| `src/hub.ts` | 22 | Classic: boot, through the shared diorama kit |
| `src/broadway.ts`, `src/broadway/` | | The Vancouver place: [transit-vancouver.md](transit-vancouver.md) |
| `src/brussels.ts`, `src/brussels/` | | The Brussels place: [transit-brussels.md](transit-brussels.md) |
| `src/mechelen.ts`, `src/mechelen/` | | The Mechelen place: [transit-mechelen.md](transit-mechelen.md) |
| `src/waterfront.ts`, `src/waterfront/` | | The Waterfront place: [transit-waterfront.md](transit-waterfront.md) |
| `src/antwerp.ts`, `src/antwerp/` | | The Antwerp place: [transit-antwerp.md](transit-antwerp.md) |
| `src/rotterdam.ts`, `src/rotterdam/` | | The Rotterdam place, a trial: [transit-rotterdam.md](transit-rotterdam.md) |
| `src/cologne.ts`, `src/cologne/` | | The Cologne place: [transit-cologne.md](transit-cologne.md) |
| `src/drive.ts`, `src/drive/` | | The Drive, a trial place: [transit-drive.md](transit-drive.md) |
| `src/lines.ts`, `src/shapes.ts` | 59, 87 | Lines on a map (pure), and shapes at an angle, for a place from a map |
| `src/setup.ts` | 9 | The page: the shared diorama stage |
| `src/loop.ts` | 42 | What moves in a frame, for the shared diorama loop |
| `src/view.ts` | 10 | The camera's numbers for the shared diorama view: turn, tilt, zoom, canvas size |
| `src/furniture.ts` | 55 | Where the stop poles, the lamp posts and the bollards stand (pure) |
| `src/focus.ts` | 6 | The floors that a close view can look at (pure) |
| `src/dims.ts` | 203 | Every size (pure) |
| `src/saved.ts` | 16 | Moves the saved values of the Dev rows that have a new name (pure) |
| `src/lanes.ts` | 315 | The lanes, the bus routes, the trams' turning tracks, and where two of them meet (pure) |
| `src/moves.ts` | 13 | How each kind of road vehicle moves, for both places (pure) |
| `src/traffic.ts` | 269 | Road traffic: lights, followers, and the give-way rule at the roundabout (pure) |
| `src/rail.ts` | 219 | The timetable: run in, stand, leave; trams wait for the lights (pure) |
| `src/zebras.ts` | 52 | The crossings: who walks where, and which lanes and tracks lie on them (pure) |
| `src/routes.ts` | 140 | The hub's floors, what stands on them, and the flights between them (pure) |
| `src/crowd.ts` | 71 | The hub's stops and gates, for the shared diorama crowd (pure) |
| `src/scene/people.ts` | 38 | The hub's people on the shared diorama cards: the crowd, riders and cyclists |
| `src/conditions.ts` | 5 | The weather state, on the shared conditions (pure) |
| `src/weather.ts`, `src/skies.ts` | 9, 18 | The hub's weather on the shared diorama kit; the choices and their row, for both places |
| `src/scene/roofs.ts` | 11 | The bus shelters' roofs, for the rain and the wet ground |
| `src/scene/wet.ts` | 18 | The wet street's mirror and the rain, made with the shared diorama kit |
| `src/hours.ts` | 30 | The hours, the working day, how fast the running day goes, and the row in the Settings, for each place (pure) |
| `src/busy.ts` | 10 | How many people, cars and cyclists each hour brings (pure) |
| `src/hour.ts` | 6 | The hour that the viewer chose |
| `src/time.ts` | 28 | The hour for the shared diorama day: when the streets fill, and what the clocks and lamps need |
| `src/scene/lamps.ts` | 55 | The night's lamps, and where they stand |
| `src/film.ts` | 7 | The shared Look: Lively, or Film over the finished frame |
| `src/scene/grade.ts` | 8 | The shared Colour grade as the last step of every material |
| `src/scene/light.ts` | 21 | The traced shadows, the mirrors and the light on every material, made with the shared diorama kit |
| `src/scene/lit.ts` | 34 | The block's light, made with the shared diorama kit: the field, the lamps, the soft light and the probes |
| `src/scene/world.ts` | 15 | Scene, camera and lights: the shared diorama world with the hub's sizes |
| `src/scene/grey.ts` | 54 | The block's parts, curbs, cutaway and surfaces: the shared diorama kit (`shared/diorama/`) with the hub's sizes |
| `src/scene/subway.ts` | 81 | The two subway lines in their hall, for when `SUBWAY` is true |
| `src/scene/build.ts` | 177 | The block, level by level |
| `src/scene/square.ts` | 154 | The station square: ground, roundabout, soil |
| `src/cyclists.ts` | 157 | The cyclists: their routes, the wait at the avenue, the ramp (pure) |
| `src/scene/cyclists.ts` | 30 | The bicycles that ride, and the riders' places |
| `src/scene/platform.ts` | 101 | The train platforms: the white line, the ribbed tiles, the track signs and the clocks |
| `src/scene/furniture.ts` | 50 | The stop poles and the bollards |
| `src/scene/cycle.ts` | 77 | The cycle path, its crossing, the ramp, the bike park's racks and fence |
| `src/scene/bikes.ts` | 26 | The parked bicycles |
| `src/scene/signs.ts` | 61 | The give-way signs and blue signs at the roundabout |
| `src/scene/stops.ts` | 35 | The square's bus stops: marks, shelters |
| `src/scene/park.ts` | 119 | The park: lawns, the knoll, flowers, trees |
| `src/scene/rails.ts` | 27 | The two rails of a track, straight or in a bend |
| `src/switches.ts` | 58 | The crossover and the siding: their ways, switches and signals (pure) |
| `src/yard.ts` | 95 | Who holds the blades, and the shunter with the IC's third coach (pure) |
| `src/scene/switches.ts` | 114 | The station's rails: blades that move, frogs, check rails, motors, small signals |
| `src/scene/traffic.ts` | 90 | The road vehicles: place, the buses' bodies, moving copies, the people who ride in the buses |
| `src/scene/cars.ts` | 30 | The cars and vans of both places: the shared cars as moving copies, with paint, lamps and springs |
| `src/scene/rail.ts` | 169 | The trams, trains and subway: place, moving copies, the people who ride in them |
| `src/scene/vehicles.ts` | 13 | The shared vehicles: one set for the road and the rails |
| `src/scene/wires.ts` | 127 | The overhead wires, their poles and gantries |
| `src/scene/signals.ts` | 152 | The junction's Belgian lights: for cars at the stop lines, for people at the crossings, for trams at the tracks |
| `src/ui/bar.ts` | 89 | Bar spec |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Probes | 31 x 6 x 39 probes, 160 rays each (8 layers with the subway) | `shared/probegi.ts` | Run at the start and after a change of a light row, never in a frame. The rays march the distance field: 0.6 m cells, from the block's big boxes. They meet the sky, the sun and the lit ceilings underground, and bounce three times |
| Shadow | 4096 x 2048 | Depth | Vehicles, people and thin parts only: the big boxes cast their shadows through the field. With GI and ray tracing on, a close view uses it only to find where a shadow's edge is. Draws each frame while the traffic drives. The outer walls cast no shadow, and nor does what the front cut hides (a patched `MeshDepthMaterial`) |
| Scene | Screen | `MeshStandardMaterial`, patched | Eleven meshes: the big boxes, the thin parts, the wires (no shadow), the soil under the square, four walls, and the shelters' glass (two tubes more with the subway). Six instanced meshes for the junction's lamps, one for each thing that a lamp shows |
| Scene, cars | Screen | The materials of `shared/vehicles/car.ts`, dressed by `shared/diorama/cut.ts` | Eight instanced meshes a kind. Each copy carries its paint, its way and lean, and its brake lamps |
| Scene, vehicles | Screen | The materials of `shared/vehicles/kit.ts`, dressed by `shared/diorama/cut.ts` | Two instanced meshes a model: the body, then the glass. Each vertex carries its paint, finish and lamp; each copy carries its doors and its direction |

`light.ts` patches every lit material once more. The probes give its bounced light. A ray marches the field to the sun; the shadow's edge widens with the way from its caster. Under a low sun the field's cells of 0.6 m show as teeth, so there the shadow map casts for the big parts too (`uLow`, from 21 down to 15 degrees).

The shadows that vehicles, thin parts and people cast on the block are traced too (Tom, 2026-12-24: "can we have all reyatraced pls"). Where a pixel is smaller than 5 cm, a wide look in the shadow map finds each edge, and nine rays go to the sun's disc there. The rays go out in a picture of half the frame's width and height (`shade.ts`): the block first draws how far each point is, then one flat pass traces, and the materials read the answer from points at the same distance (Tom, 2026-12-24: "the reflections are very very slow and glitchy on rtx"). A weak moon, or a sun behind rain clouds, gets no rays. They meet the triangles of the real models (`shared/vehicles/trace.ts`), and `folk.ts` meets the flat figures. Farther out, and on the vehicles themselves, the shadow map stays: rays there cost too much.

`shared/diorama/day.ts` sets every light from the shared hour. The block turns the shared sun by a fixed angle, so the afternoon keeps the light that the hub was built in. While the hour moves, the probes take the new light each frame and the shadow map casts the shadows. When the sun stands still, the rays take over again.

The hour also sets how busy the hub is (Tom, 2026-12-24: "we want to also link business on streets with ToD -- dynamic -- rush hour we have MASSIVE crowds"). `busy.ts` gives a number for each hour:

| Hour | People | Cars and vans |
|---|---|---|
| Dawn | 932 | 60 |
| Morning rush | 3800 | 78 |
| Noon | 780 | 62 |
| Afternoon | 757 | 63 |
| Golden hour | 3201 | 75 |
| Dusk | 477 | 56 |
| Night | 59 | 9 |

The slow day runs by itself (Tom, 2026-12-24: "Yes, run the day"): an hour takes a minute, and between midnight and 4 it takes 20 seconds, so a day takes about 20 minutes. Dev row "Day speed". It stops when the toy goes to sleep, and with reduced motion. The sun and the shadow map move each frame, and the probes take the new light once a second. `followSun()` makes the rays' tables anew in steps of 3 ms a frame. In the slow day people come on their own feet, and after a rush some fade out on their way.

When the viewer picks an hour, people fade in and out over a few seconds, as in a time lapse. Cars come and go at the edges, so the roads need a minute or more to follow. A full train brings more people than a quiet one, and a big crowd stands farther from the doors. More than about 80 cars block the ring, so the rush stops there. A phone shows half of the people. The full crowd costs 1.2 ms of script a step (Node, 2026-12-24) and no GPU time that a forced frame shows.

The lamps' light is worked out once, at the start: a grid of 1.5 m holds how much light comes from the lamps and from where, with the shadows of the block's big parts. Each pixel reads it once, and the probes bounce it. One uniform (`uLampK`) turns it up at dusk. At Medium and High, people and vehicles cast soft shadows from the two lamps that light the ground most (`shared/diorama/lampshade.ts`; Tom, 2026-12-27: "Lamp shadows"). Dev rows "Lamp shadows". Commercial–Broadway, Brussels and Mechelen have them too (Tom, 2026-12-27: "Good, add them all"). Waterfront and the Drive have no lamps yet. At night the headlamps of cars and buses light the road ahead (`shared/vehicles/beams.ts`, Dev row "Headlamp beams").

Rain comes from the shared weather state. Clouds hold the sun back, and the ground wets in seconds and dries more slowly. A point is dry when the distance field finds a big part over it, so the underpass and the hall stay dry; the drops use the same test. The bus shelters are too thin for the field, so rain falls through their roofs.

A wet street mirrors a second view of the scene, drawn from under the road at half the size, with the rays off. A running scene draws it in every second frame. A second small pass writes how far each thing stands from the water. `shared/wetground.ts` blurs the picture by the roughness and that distance, so a foot at the water stays sharp and a lamp far above it spreads (Tom, 2026-12-24: "pbr blur on the puddles too"). Dev row "Puddle roughness". No rain falls under the bus shelters, and the ground there stays dry. Near lamps and headlamps are drawn brighter in that view than on the screen. While the eye is still, three quarters of the last picture stay, so a far lamp does not flash (Tom, 2026-12-24: "so so so much flashing -- esp at night"). The view is drawn only while the ground is wet, and rain costs 3 to 4 ms a frame at 1369 x 1021 (forced frames, 2026-12-24). In the open pane, Film holds its 30 frames a second at the first view, at night in the rain, with the rays on.

`shared/diorama/skin.ts` gives each tone its surface. Every vertex carries the number of its tone (`aTone`). Concrete, pavers, painted metal and rail tops come from `shared/surfaces-gl.ts`. Asphalt, road paint, soil, grass, leaves and bark use the same relief tiles. The surfaces mirror a plain sky, dimmed by the probes' light, so the underground does not shine.

The cars, and the glass of all vehicles, mirror the place by rays (`shared/vehicles/mirror.ts`; Tom, 2026-12-24: "Yes, reflections"). They draw first into a picture of 0.4 times the frame's width and height, with one ray a pixel, and their materials read it (Tom, 2026-12-24: "we wanna reduce the resolution of ray trace reflections"). Dev row "Reflection resolution". From afar the picture is not drawn. A ray meets the triangles of the block's big parts and of the 16 nearest vehicles (Tom, 2026-12-24: "still see vehicle blouckouts"). People, poles and trees do not show in it. The paint of buses, trams and trains takes a soft light with no ray, and so does a pixel wider than 5 cm. The GI and ray tracing switch turns it off too.

Cost, forced frames at 897 x 910 on Tom's Mac, 2026-12-24: 13 ms at the first view, 12 to 21 ms close to vehicles. The shadow map alone takes 8 to 12 ms.

The near plane moves out with the camera, so faces that lie 4 mm apart no longer flicker in a far view (Tom, 2026-12-24: "z fighting on front and end of trains").

At Low and Medium, the soft light keeps the shade under the station (Tom, 2026-12-24: "imitate what gi does but on non-gi -- like the soft shadowing under the station"). It is the probes' light on a grid of 1.5 m, in one texture that each pixel reads once. A frame then costs about 40% less than with GI and ray tracing.

A pass that draws the depth first was tried and taken out: the two passes did not agree on the depth, and close views had holes.

The patch of the block does three things. All parts fade to the background past the block. A wall drops its pixels over a height that `shared/diorama/cut.ts` moves, storey by storey. The soil under the square drops with the back wall. A tube drops the half that faces the camera.

### Uniforms

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uField` | sampler3D | The distance to the nearest big box, in metres | 240 x 88 x 268, half floats |
| `uSunWide` | float | The sun's width, as a slope | 0.03 |
| `uDetail`, `uRelief`, `uMirror` | float | The block's surfaces: detail, relief, mirror. Dev group "Block surfaces". Detail 0 is the plain tone | 1, 0.8, 0.7 |
| `uOpen` | float | One wall's opening | 0 shut to 1 open |
| `uReach` | vec4 | Where the lines end: left, right, back and front | Left 57.5 to 96 m; right 61.5 to 96 m; back 138 to 158 m; front 20.6 to 66 m |
| `uAxis` | vec3 | A tube's direction in x and z; its height in y | From `dims.ts` |
| `uMirror`, `uInside`, `uLamps`, `uGlass` | float | The vehicles' mirror, light inside, lamps and glass. The light at the spot dims the mirror, so a vehicle in shade is dark | 0.45, 0.55, 2.4, 0.4 |
| `uTint` | float | How much darker the side windows are than the windscreen (Tom, 2026-12-24: "tint bus, tram, train etc windows"). Set in `FX_PRESETS.transit` | 0.6 |

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail` from `shared/detail.js`, at the shell's caps |
| Slow-frame step | `detail` |
| Idle | After 10 minutes with no input the traffic slows to a stop in 10 s and the loop ends (`slowTV`). An input wakes it. A hidden page stops at once |
| Reduced motion | All vehicles and people stand still. A drag turns with no ease and no throw; a wall opens at once |
| Start-up | Shell default. A build error or a failed module shows the fail line |
| Triangles | First view, without the subway, 2026-12-25: 0.8 million in 107 calls for the scene in dry weather. The shadow map draws about 0.7 million more, and `renderer.info` leaves them out. |
| Frame time | Heavy rain with ray tracing, 1724 x 1667 pixels, on Tom's Mac in the in-app pane, 2026-12-25: 27 ms with the subway, 20 ms without it, and about 1 ms less with the mirror in every second frame. |
| Measured | Asleep: 0 frames asked for in 2 s. Awake: 120 fps in the in-app pane on Tom's Mac, with about 1.1 ms of script a frame, 2026-12-23. That was before the subway model. With it: 43 draw calls and 628,000 triangles a frame, shadows included. With the buses: 46 draw calls, 910,000 triangles, and 36 fps in the pane on a busy Mac; 60 fps is not confirmed. With the tram, the wires and the square with its park: 6 to 22 ms a frame, middle 14 ms, script and GPU, 60 frames a second over 12 s at 681 x 781 in the pane, with the left road's cars. With the square's trams: middle 17 ms, longest 36 ms, 63 frames a second over 10 s at 2118 x 1300, 2026-12-23. With the square's buses: 57 draw calls, 1.31 to 1.44 million triangles, shadows included, and 60 frames a second over 9 s at 930 x 926 in the pane. With the people on the square: 57 draw calls, 1.32 million triangles, 60 frames a second over 9 s at 902 x 926, middle 16.7 ms, longest 33.4 ms. With the real trains, and with fewer edges on the round corners of all vehicles: 61 draw calls, 1.09 million triangles, 60 frames a second over 5 s at 902 x 926, longest 17.5 ms. With the real cars and vans: 81 to 84 draw calls, 1.16 to 1.35 million triangles, 60 frames a second over 5 s at 902 x 926, longest 17.7 ms. With the bounced light and the traced sun: 60 frames a second at 1982 x 1820 on a quiet Mac, 48 to 51 on a busy one, 2026-12-24. With the longer block: 60 at 2016 x 1504. The field and the probes take about 0.1 s at the start. With all the trains and the timetable, 2026-12-24: 5 to 6.5 ms of GPU and script a frame at 1220 x 1146, forced and timed; with the pane in view, 60 frames a second in the first view, and mostly 25 to 58 for about 40 s while Tom played, with some stalls; he calls it smooth. A hidden pane gives false frame rates: 25 for a scene of 2.5 ms |

## State and storage

| Key | Holds |
|---|---|
| `stimming.transit.*` | Dev row values |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/transit-dims.test.mjs`: each escalator climbs at 30 degrees and lands on its floor, the subway lines and their escalators keep clear of each other, the lanes fit the road, each platform lies close to its trains, the square's strips join, the roundabout fits its lanes, and each tree stands on its lawn.

`tests/transit-rail.test.mjs`: trains keep left and trams right, each vehicle stops at its platform, a tram crosses on green and enters the ring only when it is clear, a tram touches no road vehicle, the turning tracks keep off kerbs, columns and each other, no car stops hard, the ring is open for more than half of the time, and the square's poles keep off the roads and crossings.

`tests/diorama.test.mjs` (the shared kit): the field is exact near a box and never too long, no thin part has a gap, and a slab leaves its holes open.

`tests/transit-switches.test.mjs`: the crossover joins tracks 4 and 5, the siding ends between 3 and 4, each way is smooth, the switches lie past the platforms, and the shunter keeps clear of tracks 3 and 4.

`tests/transit-yard.test.mjs`: in an hour no train meets another, none passes a switch that lies wrong, no blade moves under a train, the third coach changes hands in its place, and the signals stand clear.

`tests/transit-time.test.mjs`: the afternoon keeps the built sun, only dusk and night are dark, the rush hours are by far the busiest, and a slow day takes about 20 minutes.
`tests/transit-traffic.test.mjs`: the paths are smooth, one group at most has green, only buses use the bus lanes, no vehicle touches another or runs a red light, and the buses stop in their bays and shut their doors before they move.

`tests/transit-rush.test.mjs`: five minutes of the morning rush: the roads keep moving, and no vehicle drives on a crossing with people on it.

`tests/transit-cyclists.test.mjs`: the riders keep to their lane, cross on green, touch no vehicle and no other rider, stop for people on foot, and use the park both ways.

`tests/transit-crowd.test.mjs`: the crowd follows the hour, a way leads from each stop to each other stop, people stay on their floors and out of the walls, they board standing vehicles only, nobody is on a crossing when a vehicle drives on it, and nobody waits long at one.

## Known issues

- No favicon yet: `tools/favicons.mjs` launches a browser, so Tom runs it.
- A phone held upright shows the middle of the block, not its ends.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-vr8w` |
| Plans | `docs/plans/transit.md` |
| Version | None |
