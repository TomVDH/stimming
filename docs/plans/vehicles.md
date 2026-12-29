# Shared vehicles (`shared/vehicles/`)

Status: Tom's yes, 2026-12-24 ("Yes, start step 1", "Yes, start step 2"); steps 1 and 2 are built; step 3 ("Start step 3"): the curved body, the two pickups, the clown truck, the small hatchback, the estate, the SUV and the two EVs are on trial in City lab · Bean: `stimming-9y5h` · Before it: [cars.md](cars.md)

Tom, 2026-12-24: "can we spawn a subsession to expand and fine tune the ars shared module fr now -- lets add the buses trams and trains to that as well -- vehciles module we'll rename it -- also cars can have raymarched reflections -- or traced -- like we do it in deppanuer".

## Goals

- One shared module holds the cars, the buses, the tram, the train and the subway train.
- Transit hub keeps no vehicle model of its own.
- A move changes no pixel. A change of look is its own step, with Tom's look.
- Cars and other glossy vehicles mirror the place that they stand in.

## Non-goals

- The timetable, switches and shunting: the Transit hub session plans them (`stimming-walm`).
- The cheap instanced traffic of Train Ride (`stimming-issx`) and Dépanneur's cars under snow (`stimming-snej`).

## Files

All TypeScript, built file by file to sibling `.js`. The old three files go; no alias stays.

| File in `shared/vehicles/` | Holds | Comes from |
|---|---|---|
| `index.ts` | The door: `VEHICLES`, `makeVehicles`. It loads all the models, so a toy with cars only imports `car.ts` by itself | new |
| `sizes.ts` | Lengths, axles, doors, joints, floors, the driver's place. No three.js, so a traffic sim can read it | `transit/src/traffic.ts` and `rail.ts`, sizes only |
| `car.ts` | Car kinds, bodies and the rig | `shared/cars.js` |
| `carbody.ts` | The curved body of a car | new |
| `rig-tsl.ts` | The car rig for WebGPU | `shared/cars-tsl.ts` |
| `looks-tsl.ts` | The car paint, lamps and glass for WebGPU | new |
| `springs.ts` | The body on springs | `shared/carsprings.js` |
| `kit.ts`, `hull.ts`, `panto.ts` | Paints, glass, lamps, door leaves, body shape, pantograph | `transit/src/scene/` |
| `bus.ts`, `tram.ts`, `train.ts`, `subway.ts` | The models | `transit/src/scene/` |
| `intercity.ts`, `highspeed.ts`, `redhst.ts`, `bluehst.ts`, `doubledeck.ts`, `shunter.ts`, `metro.ts`, `carriage.ts` | The IC, the HST, the red HST with shared bogies, the blue HST of sixteen cars, the two-floor IR, the shunter, the driverless metro, and the parts that carriages share | new |
| `coach.ts` | The North American buses: a trolleybus, a bendy trolleybus and a fast bendy bus, and the pair of poles | new |
| `freight.ts` | The North American freight train: a diesel locomotive, a well car, a hopper, a tank car and a container | new |
| `commuter.ts` | A two-floor commuter train of Vancouver: a coach of 25.91 m, a cab car and a diesel locomotive of 17.86 m (`stimming-nstn`; Tom, 2026-12-27: "Good, build the trains") | new |
| `firstmetro.ts` | The first driverless metro car of Vancouver, of 1985: 12.7 m with its couplers, pairs back to back (`stimming-5puj`; Tom, 2026-12-27: "have to model those too") | new |
| `lighttrain.ts` | The driverless light train of Montréal: 19.05 m a car with its couplers, pairs back to back, a wire at 4.5 m (`stimming-9ss4`; Tom, 2026-12-28: "Good, build trains") | new |
| `corridor.ts` | The intercity train of Montréal: a diesel locomotive of 21.79 m, coaches of 25.91 m, and a last coach with a cab (`stimming-ly8t`; Tom, 2026-12-28: "Good, build trains") | new |
| `ferry.ts` | A harbour ferry of 34.29 m: a catamaran with two equal ends, six doors a side (`stimming-ei9u`; Tom, 2026-12-27: "Good, build the ferry") | new |
| `marine.ts` | A ship's own PBR materials (`stimming-t4r8`; Tom, 2026-12-27: "can we seriously pbr the seabus") | new |
| `bvh.ts`, `trace.ts` | The triangles of all models as trees in one texture, where each copy stands, and the rays to the sun | new |
| `mirror.ts` | Traced reflections for WebGL2 (step 4) | new |
| `trace-tsl.ts`, `mirror-tsl.ts`, `pass-tsl.ts` | The same rays on WebGPU (`stimming-wvxe`) | new |
| `cars-tsl.ts` | Many cars on WebGPU | new |
| `vehicles-fx.ts` | `VEHICLES_FX`: the knobs and their defaults | `LOOK` and `SPRINGS` |

Speeds, stops and waiting times stay in the toy.

The rare car (Tom, 2026-12-25: "Can we get the EL in as a ultra rare spawn for whenever the vehciles moduel is invoked"): `rareCar()` gives one answer for a page. Each page has the car, once: `RARE.odds` in `sizes.ts` is 1 (Tom, 2026-12-27: "lets make my car shopw up 1x always vs 3 / 10"). Before, it was 3 in 10 (Tom, 2026-12-25: "let's have ANY toy that uses the vehicles /cars -- have one acura spawn 3/10 chance"). `makeVehicles` gives the answer as `V.rare`; a toy that calls `makeCar` by itself asks `rareCar()`. The answer is then `compact`, and the toy gives that kind to one car. It is the close-up model of about 212,000 triangles in 23 meshes, with lit lamps, halos and indicators. From a distance, for its shadow and for the rays it is the far model of 1,900. The address with `?rare` always has it. Transit hub uses it. Its body is level 1 of the Blender model in `tools/compact-sedan/` (Tom, 2026-12-26: "Yes, build step"), packed as `compactnear/level1.js` (3.9 MB). `car.ts` loads that file before the page makes its first car, only on a page with the rare car. A page that always shows the car calls `loadCompact()` itself: the Vehicles card and the city workbench do. If the file does not load, the car has its first body, built in `compact.ts`, `compactskin.ts`, `compactlamp.ts`, `compacttail.ts` and `compactwheel.ts`.

## API

```ts
VEHICLES.tram                 // label, family, size, and its bodies from front to rear
makeCar(keep, { kind, … })    // one car, as today
const V = makeVehicles({ keep, add, room, values, dress })   // V.tune() takes values again
V.cars('sedan', count)        // set(matrix, { way, sway, brake, paint, signal, dark }), done()
V.body('trainCab', count, { wire, livery, parked })   // set(matrix, { near, far, leads }), done()
```

- `add` puts a mesh in the toy's scene. `room` is what the paint mirrors.
- `dress(material, part)` lets a toy add its own shader part. Transit hub adds its fade and its cut there.
- `makeVehicles` makes all its materials at once. Transit hub calls it before `lightUp()`, which patches the scene's materials once, at boot.
- A train is a list of bodies in `sizes.ts`, with a paint set and a wire height. A new train kind is one more list and its bodies.
- The list is the usual make-up, not a fixed one. The toy places each body, so a coach can leave one train and join the next.

Room for the kinds in [transit.md](transit.md) (`stimming-walm`):

| Kind | Needs from the API |
|---|---|
| IR | A cab, a coach and a cab turned round |
| IR, two floors | Two door floors in one body |
| IC | A locomotive with no seats or doors for people, and loose coaches |
| HST | A long nose at each end, 8 bodies |
| Shunter | One body, no wire and no pantograph |

## Users

| User | Renderer | Change |
|---|---|---|
| Transit hub | WebGL2, 0.170 | Cars in step 1, all the rest in step 2 |
| Robot car park | WebGPU, 0.186 | Import paths in `carkit.js`; ask its session first |
| Leaky condo | WebGL2, 0.170 | Import path and preload |
| City lab | WebGL2, 0.170 | Import path |
| `shaderbench/spikes/r187.html` | Both | Import path |

The bus, tram and train shaders are WebGL2 only. A WebGPU half waits for a WebGPU toy that asks for one.

## Steps

Each step has its own bean and commit.

1. **Rename.** The three car files move. Every user moves in the same commit. Check: a test compares each car's points with the old ones, then a look at each user.
2. **Buses, trams, trains, subway.** They move with the kit. Check: the same points, draw calls and triangles as before. Then the FX lab card, the Dev rows and the tests.
3. **Fine-tune the cars.** Below.
4. **Reflections.** Below.

New build entries need one `npm run build`, or one restart of `npm run dev`, after step 1 and after step 2.

## Fine-tune

Seen close, the cars read as boxes: flat sides, flat bonnet and roof with hard edges, box lamps, black glass. One change at a time, in this order:

1. **Body:** sides that curve and draw in at the nose and the tail, a round shoulder, a smooth bonnet and roof, lips on the wheel arches.
2. **Front and rear:** shaped lamps, grille and bumpers that lie in the body.
3. **Glass:** separate panes, dark seats and a driver behind them.
4. **Wheels:** a deeper rim and a brake disc.
5. **New kinds:** the line-up below.

### Line-up

Tom, 2026-12-24: "Lets actually rework the vehicles -- hatchback, small hatchpack, pickup truck, covered pic up truck, EV, cybertruck […] this is always a clown vehicle", then "Yes, pickup first". One kind at a time, each with Tom's look in City lab, before the lamps, the glass and the wheels.

| Group | Kind | State |
|---|---|---|
| Pickups | Open bed | On trial in City lab |
| | Clown truck: a flat steel wedge, no brand, no real symbol, a clown drives it | On trial in City lab |
| | Covered bed: a painted hard cover with dark windows | On trial in City lab |
| Small | Small hatchback: short, tall, one door on each side | On trial in City lab |
| | Hatchback: four side doors, a wide rear pillar, a sloped back | Reworked, on trial in City lab as "Hatchback, curved" |
| Family | Sedan: a long bonnet, a wide sloped rear pillar, a flat boot | Reworked, on trial in City lab as "Sedan, curved" |
| | Estate: the curved sedan's front and doors, a long roof, a steep back | On trial in City lab |
| | SUV: tall, big wheels, dark strips round the arches and along the sill | On trial in City lab |
| Electric | EV hatchback: no grille, a short nose, a light bar front and rear | On trial in City lab |
| | EV sedan: one long roof curve, flush handles, light bars | On trial in City lab |
| Work | Small van | Next: rework, curved body on trial |
| | Large delivery van, taxi with a blank roof sign | To do |
| Funky | Compact sedan of 2000, in metallic phthalo green: a close-up body from the measured sheet (`shared/vehicles/compact.ts`) | On trial in City lab |
| | Supercar, boy racer, johnny bakske | To do |
| | Wreck, with the rusty finish | To do |
| | Military vehicles, with the matte finish | To do |

Funky rides: Tom, 2026-12-24: "lets get some funky rides too -- super cars -- boy racers -- johnny bakskes -- absolute pieces of shit - military vehicles -- as well as an Acura EL 2000 in metallic pthalo green". The compact sedan follows the side, front and top drawings in the maker's press book of January 1997 for the car's Japanese twin (`honda.co.jp/factbook/auto/DOMANI/19970130/do97-007.html`), and photos: 4.48 x 1.7 x 1.395 m, wheelbase 2.62 m, track 1.475 m, tyres 195/55 R15. Its near body follows the measured sheet [compact-sedan.svg](compact-sedan.svg), with see-through glass and a cabin. It has no badge and no maker's name. On its far body the lamps, grille and bumper lines are strips that lie on the skin (`band()` in `carbody.ts`). The coloured ones share one material, so it costs one draw more than a plain car.

Budget: a near car stays under 6,000 triangles (now 5,600; the compact sedan has 146,000, for close views of one car), a far car under 2,000 (now 1,950).
A new body shows in City lab first, then in Transit hub. Robot car park and Leaky condo keep the old body until Tom has looked at each. Then the old body goes.

## Paint finishes

Tom, 2026-12-24: "we need a variety of colours and body paint finishes -- some pearlescent, some matte, some rusty and fucked up".

| Finish | State |
|---|---|
| Gloss | The look of before |
| Metallic: bright face-on, dark at the edge, small flakes that glint | On trial in City lab |
| Pearlescent: the colour turns with the angle, blue to violet, red to wine, white to rose and cream, yellow to copper | On trial in City lab |
| Matte: no clear coat, no sharp reflections | To do |
| Rusty: faded paint, rust at the lower edges and round the arches, dirt | To do |

The bigger list of colours is `CAR_PAINTS` in `sizes.ts`: 19 street paints, each with its share of 100 cars (Tom, 2026-12-27: "also more car colours"). A toy passes `paint` as a number from 0 to 1, or a colour of its own.

Then a finish for each copy in `cars()`, so a kind stays one draw a part. Robot car park needs the same in TSL.

## Suspension

Tom, 2026-12-24: "ensure buss etc etc have suspension too -- do trains need it".

- Cars and vans had it. The two buses have it now: the body dives, leans and swings, and the wheels stay on the road.
- The trains, the tram and the shunter have none. A train is long and brakes softly, so its nose would move about half a centimetre. The platforms also need its floor to stay level.

## Reflections

Dépanneur marches a ray through the finished frame (`shared/screenlight-tsl.ts`). That needs `WebGPURenderer`, and it loses what the frame does not show. So each renderer gets the way that fits it:

| | WebGL2: Transit hub | WebGPU: Robot car park |
|---|---|---|
| Way | Rays through the place itself, in a picture of 0.4 times the frame | Screen reflections, the same module as Dépanneur |
| Sees | The triangles of the block's big parts and of the other vehicles | All that is in the frame, sharp |
| Misses | People, poles, wires, road paint | What is outside the frame or hidden |
| Where a ray hits nothing | The plain room of today | The plain room of today |
| Needs | One texture with all triangles and their trees, about 21 MB; 0.9 s to build | A second set of pictures (normals, roughness) in its frame |

- Built for Transit hub on 2026-12-24 (`stimming-phr1`; Tom: "Yes, reflections"). `mirror.ts` asks the host for `mirLight` and `mirSoft`.
- A ray meets the triangles of the 16 nearest vehicles (`bvh.ts`, `trace.ts`). Pictures on boxes came first; Tom: "still see vehicle blouckouts".
- The cars and all glass send a ray. The paint of buses, trams and trains takes the soft light: a ray in that shader slowed every pixel of them.
- The same trees trace the sun shadows on the block (Tom, 2026-12-24: "can we have all reyatraced pls").
- The rays go to a small picture of their own, and the shaders of cars and glass only read it (`stimming-5kvd`; Tom, 2026-12-24: "we wanna reduce the resolution of ray trace reflections"). `makeRayPass` draws it, on the small pass of `pass.ts`; row "Reflection resolution". A texel beside the vehicles has no say, so no edge takes dark from there.
- Strength 0 is the look of today.
- Cost, forced frames at 897 x 910 on Tom's Mac: 13 ms at the first view, 12 to 21 ms close to vehicles, for the whole frame.
- Transit hub goes first. Robot car park is next, with its session. Leaky condo has no field: its cars can take a short list of boxes later, on its own yes.

## Dev rows and presets

One group, Vehicles: mirror, light inside, lamps, glass, springs, and from step 4 reflection strength, reach and steps. A toy's own values stand in `FX_PRESETS`. The old rows change their ids, so values saved in the browser start at the defaults again.

## Done

One module, no copy in Transit hub, every user works, `npm run check` shows no new error, the tests pass, `shared/AGENTS.md` has its row, all is pushed.
