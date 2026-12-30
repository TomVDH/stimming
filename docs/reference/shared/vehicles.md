# `shared/vehicles/`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The shared vehicles (Tom, 2026-12-24: "vehciles module we'll rename it"): cars, buses, trolleybuses, a tram, a train, an IC, an HST, a red HST, a blue HST, a two-floor IR, a subway train, a driverless metro, its first car of 1985, a driverless light train, a North American intercity train, a shunter, a freight train, a two-floor commuter train and a harbour ferry.
- Plan: `docs/plans/vehicles.md`.
- Each file has its own import, so a toy with cars only loads `car.js`.

## `vehicles/index.ts`

- The door to all the models (WebGL2, three.js 0.170 to 0.187).
- `makeVehicles({ keep, add, room, dress, values })` makes the materials once.
- `body(id, count, { wire, livery, parked })` gives copies of one body.
- `parked` copies never move: set them once; they cast no shadow and meet no ray.
- `livery` is `flemish` (the default) or `brussels`, for the tram, the buses and the subway train (Tom, 2026-12-25).
- `dutch` is for the one-floor train (`trainCab`, `trainMid`): white sides, a blue window band, yellow doors (Tom, 2026-12-28: "White, blue, yellow").
- `rotterdam` is for the tram: silver over grey, a red and green block, green seats, and a front of its own with a deep round windscreen (Tom, 2026-12-28: "we can do better for the RET tram").
- It is for the subway train too: silver with grey doors, a grey and red block, and a leaning front with a dark roof edge (Tom, 2026-12-28: "Yes, subway next").
- The city bus and the bendy bus are silver, with a high roof, a deep front, and a blue block that fades in before a red stripe (Tom, 2026-12-28: "Yes, buses next").
- A body with no such livery keeps its plain colours.
- Each copy: `set(matrix, { near, far, leads, sway })` for each copy, then `done()`.
- `sway` leans a body on its springs; a bus's wheels stay on the road.
- `springs` and `busSprings` are the feel to pass to `stepSway()`.
- `cars(kind, count)` does the same for cars: `set(matrix, { way, sway, brake, paint, signal, dark })`; `paint` is a colour, or a number from 0 to 1 that picks a street paint from `CAR_PAINTS`; `signal` (`left`, `right` or `both`) blinks the car's amber indicators, each car in its own step (Tom, 2026-12-27); `dark` puts all lamps out, for a parked car.
- Two draw calls a body, eight a car kind.
- `room` is what the paint mirrors; `plainRoom(renderer)` gives a plain one.
- `dress(material, part)` adds the toy's own shader part.
- Make the vehicles before a patch that walks the scene's materials.
- `values` holds the knobs of `VEHICLES_FX`; `tune()` takes them again.
- Shader bench card: Vehicles.
- Test: `tests/vehicles.test.mjs`.
- Transit hub is the first user.

## `vehicles/sizes.ts`

- The one place for vehicle sizes, with no three.js, so a traffic sim can read it: `CAR`, `BUS`, `LONG`, `TRAINS`, `GAUGE`, `SHIPS`, and `VEHICLES`, the list of all kinds with their bodies.
- `CAR_PAINTS` is the one list of street paints for cars, each with its share of 100 cars, and `carPaint(at)` gives the place in it for a number from 0 to 1 (Tom, 2026-12-27: "also more car colours").
- A new train kind is one more list in `TRAINS` and its bodies.
- The toy places each body, so a coach can change trains.
- A `Unit` with `bogies` goes on those two points of the track: the red HST's trailers share their bogies, and a shared one lies in the joint.

## `vehicles/kit.ts`, `hull.ts`, `panto.ts`

- The parts that the bodies are built from: paints, glass, lamps and door leaves; the body shape and bellows; the pantograph.
- `bike.ts` (a city bicycle, and `farBike`, a simple one for afar; `paint` in `set()` tints each copy), `bus.ts`, `coach.ts` (the North American trolleybus, a bendy one, a fast bendy bus, and `trolleyPoles`: one pair for each trolleybus, which the toy turns to its wires), `tram.ts`, `train.ts`, `intercity.ts` (the IC: a locomotive and coaches), `highspeed.ts` (the HST), `redhst.ts` (the red HST `hstRed`: a power car at each end and eight trailers on shared bogies), `bluehst.ts` (the blue HST `hstBlue`: sixteen cars, each on its own two bogies), `doubledeck.ts` (the two-floor IR), `shunter.ts`, `freight.ts` (a North American freight train: a diesel locomotive, a well car, a hopper, a tank car, and a `container`; `paint` tints each wagon), `subway.ts` and `metro.ts` (four driverless cars, open to each other) hold the models.
- `firstmetro.ts` is the first car of that metro, of 1985: 12.7 m with its couplers, a flat face with a door, and two cars back to back as a pair (`TRAINS.firstMetro`; Tom, 2026-12-27: "have to model those too").
- `lighttrain.ts` is a driverless light train: two cars back to back, with one pantograph for the pair (`TRAINS.lightTrain`; Tom, 2026-12-28: "Good, build trains").
- `corridor.ts` is a North American intercity train: a diesel locomotive, a coach, and a coach with the same front as the locomotive (`TRAINS.corridor`).
- `commuter.ts` is a North American commuter train: a two-floor coach, its cab car, and a locomotive that pushes.
- `ferry.ts` is a catamaran with two equal ends; its height 0 is the water.
- `marine.ts` gives a ship real PBR materials: painted plates under a clear coat, a stained waterline, alloy, deck grip, rubber and glass.
- `made(surface, finish)` asks for one.
- They need `makeVehicles({ surfaces, open })`: `surfaces` is `makeSurfacesGL()`, or `makeSkin().surfaces` in a diorama, and `open` is what a ship mirrors, such as `daySky()`.
- `V.damp.value` is the rain on it, 0 to 1.
- Without `surfaces` a ship has plain paint.
- `carriage.ts` holds what railway carriages share: bogies, buffers, side walls with windows, and door leaves.

## `vehicles/mirror.ts`

- Traced reflections on WebGL2: `makeVehicles({ mirror: area })` gives `boxes`, which keeps each vehicle as a box with pictures of its model; `makeRayPass(renderer, …)` draws the rays into a picture of `values.rays` times the frame, and `MIRROR_READ` with `mirrorUse(p, n)` reads it.
- The head of the file says what the host gives.
- `deep` on the area is the height under which a vehicle gets no sun; it is -3, so set it lower for an open trench.
- Transit hub is the reference.

## `vehicles/trace-tsl.ts`, `vehicles/mirror-tsl.ts`, `vehicles/pass-tsl.ts`

- The WebGPU half of the traced rays (`stimming-wvxe`; Tom, 2026-12-28: "The whole toy").
- `makeTrace(TSL, boxes, area)` reads the tables of `trace.ts` and gives `nearest()` for the reflections and `sunlight()` for the shadows; it gives the same numbers as the WebGL2 shaders.
- `makeRayPass(TSL, GPU, renderer, …)` draws the reflections into a small picture, and `makeMirrorDress(TSL, GPU)` lets a lit node material read it.
- The WebGL2 backend of WebGPURenderer runs them too.
- The Vehicles card is the reference.

## `vehicles/cars-tsl.ts`

- `makeCars(TSL, GPU, { add, room, values, boxes })`: many shared cars on WebGPURenderer, with the calls of `makeVehicles().cars()`.
- Buses, trains and ships have no WebGPU half yet.

## `vehicles/pass.ts`

- `makeLowPass(renderer, { layer, share, exact, sun })`: a small picture that some meshes draw into with materials of their own, before the frame.
- The reflections use it, and Transit hub's shadow edges (`transit/src/scene/shade.ts`).

## `vehicles/beams.ts`

- The light of the headlamps on the road (WebGL2): `V.beams(count)` gives `set(matrix, front)` for each vehicle and `done(power)`; power is 1 at night.
- Transit hub is the reference.

## `vehicles/vehicles-fx.ts`

- `VEHICLES_FX`: mirror, traced reflections, their resolution, light inside, lamps, headlamp beams, glass, window tint, the car springs and the bus springs, with their defaults.

## `vehicles/car.ts`

- Cars at close-up fidelity (three.js 0.170 to 0.187; Tom, 2026-12-06: "a shared module for other toys").
- `makeCar(keep, { kind, paint, seed })` returns `group`, `length`, `width`, `height` and `body`, the paint to recolour.
- `CARS` lists the kinds: sedan, hatchback, small van, pickup with an open bed, clown truck, pickup with a covered bed, small hatchback, estate, SUV, EV hatchback, EV sedan.
- `single` there marks a kind that has one body only, such as the pickup.
- `steel` marks a kind that takes no paint: the clown truck.
- The car points along +x; its origin is on the ground under its centre.
- `rig: true` adds rolling wheels and a leaning body for instanced cars: give each instance a `ride` vec4 (distance rolled, height, pitch, roll).
- It then also returns `wb` and `track`, and `swayMatrix(out, sway)` moves a part that follows the body.
- `lamps: { value }` with `rig` lights the headlamps and tail lamps at that strength (Tom, 2026-12-24; WebGLRenderer only): give each instance a `glow` float too, the tail lamps' light from 0 to 1, high when it brakes (over 0.5 the stop lamps show red by day too, at any lamp strength; Tom, 2026-12-27), and a `turn` vec2, the light of the left and the right indicator from 0 to 1.
- The outer end of a wide lamp, or the foot of a tall lamp, is the indicator.
- Transit hub is its first user.
- `round: true` gives the curved body of `vehicles/carbody.ts`, and a kind's `curve` reshapes that body only; it is on trial in City lab until Tom has looked (`stimming-qh4v`).
- About 8 meshes a car.
- Leaky condo is the first user; its bench is `citylab/` (Cars).
- A cheap version for traffic is not built yet.
- `makeCabin({ kind, round })` gives the inside of a car as one geometry with vertex colours, and `eye`, the driver's place (Tom, 2026-12-23: the view from the driver's seat).
- `finish` gives the paint a finish of `FINISHES`: gloss, metal or pearl (Tom, 2026-12-24); on trial in City lab.

## `vehicles/carbody.ts`

- The curved body of `car.ts` (`round: true`).
- `makeSkin(skin)` makes one mesh over a plan outline, a side profile and wheel arches.
- `bed` opens the top as a pickup's bed; its inside comes back as `lining`; `shut` leaves the bed out under a cover.
- `stands` and `reach` are for a part that stands on the body, such as that cover.
- It also returns `side(x, y)`, half the width at a place, `rim(x)`, the top of the side, and `wrap(box, atFront)`, which bends a part round an end.

## `vehicles/compact.ts`, `compactlamp.ts`, `compactwheel.ts`

- The near model of the compact sedan of 2000, finer than all other cars (Tom, 2026-12-24: "I want this model to be higher fidelity than the rest"): about 146,000 triangles, 0.75 s to build.
- `compactBody()` and `compactWheel()` return triangles per coat; `car.ts` uses them when `far` is off.
- The sheet is `docs/plans/compact-sedan.mjs`.
- For close views only, one car at a time.
- On WebGPU `looks-tsl.ts` draws its paint, glass and lamp covers.

## `vehicles/meshwork.ts`

- Tools for close-up parts: `sheet()` (a smooth net), `rail()` (a bar along a path), `plate()` (a flat outline on a curved surface, with ribs), `flutes()` (ribs in a lens), `smooth()`, `solid()`, `pack()`.
- `LENS` and `METAL` hold the see-through covers and bare metals.
- `WHEEL` holds the parts of a wheel.

## `vehicles/compactnear.ts`, `compactnear/level1.js`

- The near compact sedan as its Blender build packs it: body, lamps, cabin, wheels, and the pictures of the dials and the leather.
- `car.ts` loads level 1 on a page with the rare car.
- On WebGL2, `GRIME` in `car.ts` sets its dust and mud: 0 is clean, 1 is very dirty.
- A page that always shows the car calls `loadCompact()` first.
- Without the file the car has its first body (`compact.ts`).
- `tools/compact-sedan/build/step6_module.mjs` writes the level files: never edit them by hand.

## `vehicles/compactplate.ts`

- `plateSheet(kind)` draws the rear plate of the near compact sedan, short or long, on a canvas.

## `vehicles/clowntruck.ts`

- The clown truck of `car.ts`: `makeWedge()` makes a flat steel body, its glass and its dark parts, and returns the same functions as `makeSkin()`.
- `makeClown(far)` makes the head at the driver's window, with its colours in the points: one more mesh.
- A clown always drives it (Tom, 2026-12-24).
- No brand and no real symbol goes on it.

## `vehicles/rig-tsl.ts`

- The rig of `car.ts` for WebGPURenderer (three.js 0.186; Tom, 2026-12-23).
- `rigCar(TSL, GPU, car, { place, ride })` gives a car from `makeCar({ rig: true })` node materials that roll the wheels and lean the body, shadows too, and returns the paint.
- `place` is a mat4 node for a geometry with its own instances; `ride` is the same vec4 as in `car.ts`.
- `lamps: { level, stop, turn }` lights the headlamps and the tail lamps, with stop lamps that show by day and amber indicators (Tom, 2026-12-27: "Yes, car park lamps"); `head`, `tail` and `brake` take a toy's own light.
- `car.ts` marks the two lamp materials (`userData.lamp`) and writes the indicator's place into `hub.x` and `hub.z` of the lamp's body points, so one material serves all the models.
- The close-up sedan's lamp materials carry their part of `CLOSE_LAMPS` (`mirror`, `back`, `white`, `cover`, `amber`, `signal`), and `rigCar` lights them with the same numbers: bulbs, a third brake light, indicators, and `back` for the reversing lamps (Tom, 2026-12-28: "Yes, my car's lamps").
- `capped(() => makeCar(...))` cuts the car sides as three.js 0.170 does; without it 0.186 covers a part of each wheel arch.
- Robot car park is the first user.

## `vehicles/looks-tsl.ts`

- The looks of the shared cars for WebGPURenderer (Tom, 2026-12-28: "Yes, do the car"): metallic paint, lamp ribs, tail lamp plastic that passes light, and clear covers and glass.
- `car.ts` marks each material in `userData.look`.
- `dressCar(TSL, GPU, car, { rough })` gives each marked part a node material and leaves the rest; set the colours and the coat of the plain materials first.
- The paint and the lamps are newer than the GLSL in `car.ts`: the paint is dark from the side, and the lamps' backs are deep.
- The tread and the pearl finish are WebGL2 only.
- The East Van View is the first user.

## `vehicles/compact-fx.ts`, `vehicles/compact-tsl.ts`

- The compact sedan of 2000 in one call, on WebGPURenderer and its WebGL2 backend (stimming-4g2k; Tom, 2026-12-28: "can this vehcile itself become a shared asset/card").
- `await loadCompact()`, then `makeCompact(TSL, GPU, { paint, plate, rig })` gives `group`, `coats` (for a reflection probe), `set(knobs)`, `colour()` and `step(seconds)`.
- It joins the near model, the metallic paint, the glass, the wear and the lamps.
- Its plain parts share one shader, and so do the clear lenses and windows, the two rear lamp backs, and all kinds of wear. Numbers pick the look, so set numbers, not other nodes.
- Front: `COMPACT_FX`.
- Card: Compact sedan.
- First user: East Van's View.
- WebGLRenderer toys still call `makeCar({ kind: 'compact' })`.

## `vehicles/springs.ts`

- A car body on four springs with dampers, pure maths (stimming-kszr; Tom, 2026-12-23).
- `bakeRide(size, time, pose, bump)` runs one known move once and keeps its lean; `addTrack(sway, track, t)` plays it.
- `makeRide`, `stepRide` run the springs live from a car's change of place.
- `SPRINGS` holds rate, dampers and centre of mass; `BUS_SPRINGS` holds a bus's (Tom, 2026-12-24).
- `hangSway` holds a trailer to the body before it at the joint, for the bendy bus.
- Test: `tests/carsprings.test.mjs`.
- Robot car park is the first user.
