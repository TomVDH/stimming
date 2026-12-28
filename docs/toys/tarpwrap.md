# Leaky condo (`tarpwrap/`)

Named Leaky condo by Tom, 2026-11-30; it was Tarp wrap. The id and the folder stay `tarpwrap`.

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Lekke flat /ˈlɛkə ˈflɑt/ |
| Motto | None |
| Shelf | Main, number 90, alpha, toy version 1.5 (Tom, 2026-11-30) |
| Stage | Alpha (Tom, 2026-11-30) |
| Series | Vistas (Tom, 2026-11-30; was East Van) |
| Accent | `oklch(0.86 0.1 78)` |
| Sound | No |
| Legacy build | No |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A leaky condo block in East Vancouver, in scaffold and white tarp for repair, in a wind storm at night.
Work lamps on the decks glow through the tarp. The wind fills the sheet and pulls it back onto the tubes.
Rain shows where it crosses the light. A drag across the building sends a gust.

## Rules

- The stage has no words.
- The tarp moves at real speed. A gust front crosses the face at 9 m/s. Do not speed it up.
- Practical lamps only: work lamps, sodium street lamps, and the lot's flood and cabin lamps. No neon.
- No sound layer without Tom's yes.
- The toy is an MVP on the main shelf in alpha. Add nothing Tom did not ask for.

## Controls

| Slot | Holds |
|---|---|
| Top left (choice) | Rain (on the bar since Tom, 2026-12-05; was the Settings row Precipitation, Tom, 2026-11-30): None, Light, Steady, Heavy; Steady is the default, at 0.55 of the full storm; Heavy is the full storm. It scales the Dev row Amount. It keeps the pick under `stimming.tarpwrap.amount`. |
| Bottom left (actions) | None |
| Bottom right (slider) | None |
| Key strip | `[DRAG] gust` |
| Settings | Fog (Tom, 2026-12-06: 'Yes, Tarp wrap'): none to 60 m of sight, not kept. Performance (Film trial): Look (Lively, the default, or Film, which holds 30 fps with a light frame blend and shutter blur; kept under `stimming.tarpwrap.look`) and Quality. |
| Dev (`?dev`) | Nine groups, all rows persist. Time: hour, day of the year. Sky: clear sky, cloud light, cloud speed, city glow. Weather: falling (rain, drizzle, downpour, sleet, snow, hail, none), amount, wind, gust power, haze. Block lights: work lamps, street lamp, light on the rain, road reflection, puddles. Wrapped tower: show it, banner on its front, banner floods, banner backlight, lamps behind the sheet. Far city: distance, height, turn, haze, cloud base, lamps, windows, wrapped floors. Camera: position x, height, distance, look-at x, look-at height, lens. Crane shot: rise, travel time, hold time. Picture: exposure, bloom, grain, frame rate (Auto, 24, 30, Unlimited). |

| Gesture | Does |
|---|---|
| Drag on the tarp | Sends one gust front from the start of the stroke, along the stroke. A fast stroke sends a strong front. Each 70 px of a long drag sends a new front. |
| Drag anywhere else (`?dev` only) | Two rails, both eased. Across turns the camera. Down raises it on its mast, up to 220 m; up lowers it. The camera is not held on the block. |
| Shift and drag, or right drag (`?dev` only) | Tilts the camera, and slides it sideways. |
| Double click (`?dev` only) | Puts the view back, eased. |
| Camera without `?dev` | Fixed (Tom, 2026-11-30): the opening shot shows the whole block, wide, with the far skyline in the top right. Stored camera rows do not apply. Only the gust answers the hand. |
| Click or tap | Nothing. |
| Keys | The arrow keys send a front across the face in that direction. W and S ride the height rail; A and D ride the turn rail. |
| Wheel, pinch, tilt | None |

## Renderer and libraries

| | |
|---|---|
| Stack type | Scene |
| Tier | three.js 0.170, WebGL |
| Libraries | three.js, with `EffectComposer`, `UnrealBloomPass` and `OutputPass` from `three/addons/` |
| Importmap | Word for word |

The scene has a perspective camera, lamps and a cloth mesh, so three.js draws it (`docs/stack.md`).

## Shared modules

| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `pageReady`, `stage`, `pixelRatio`, `onQuality`, `linFit`, `reduced`, `onReducedChange` |
| `shared/intro.js` | `intro` |
| `shared/precipfield.js` | `PRECIPFIELD`, `PF_KINDS` (the Falling kinds), `pfFloat` |
| `shared/smoke.js` | `SMOKE` (the phase `smPhase`, for the haze) |
| `shared/conditions.ts` | The weather state in `tarpwrap/conditions.js` (`stimming-vqjw`): one fog, wind and clock for the tarps, the rain and the clouds. It is always a storm. The Fog slider's `fogD`, `fogH` and `sunK` come from `wx.air`. |
| `shared/sunmoon.js` | `daysEvents`, `PLACES` (and `sunAt`, `moonAt` through `atmosphere.js`) |
| `shared/atmosphere.js` | `ATMOSPHERE`, `atmosphereAt`, `SUN_E` |
| `shared/air.js` | `AIR` |
| `shared/clouds.js` | `CLOUDS` (the phase `clPhase` only; the sun shafts do not apply at night) |
| `shared/megacity/near/` | The near kit (Tom, 2026-12-06: "Near kit, not hero"): `makeBlock`, `tarpFS`, `sideWall`, `ROOF`, `DEEP`, `makeFacade`, `makeStreet`, `STREET_LAMP`, `makeLot`, `makeCones`. The rows under Files say what each part draws. |
| `shared/vehicles/car.js` | `makeCar`: the two parked cars. |

## Files

| File | Holds |
|---|---|
| `tarpwrap/index.html` | The page. |
| `tarpwrap/sim.js` | The tarp: a Verlet grid, the storm wind, the gust fronts. No imports. Test: `node --test tests/tarpwrap.test.mjs`. |
| `shared/megacity/near/facade.js` | A tarp on a huge facade with no cloth sim (`makeFacade`): the sheet's shape, its lamps and its gust fronts are formulas in one fragment shader on a flat quad. |
| `shared/megacity/near/block.js` | A neighbour block at the hero's fidelity (`makeBlock`): side walls from `wall.js`, scaffold tubes, decks, lamps, and a tarp on `tarpFS`, the fragment shader the hero sheet takes too. The tarp's shape is a formula in the vertex shader, so it costs no CPU. |
| `shared/megacity/near/street.js` | The hero street (`makeStreet`): sidewalks, kerbs, worn road lines, wooden power poles with wires, and sodium lamps with a pool on the road. `STREET_LAMP` is the main lamp's place. |
| `shared/megacity/near/lot.js` | The construction lot right of the block (`makeLot`): fence and gate, formwork, rebar cages, two cabins with a stair, an excavator, a flood tower. All parts merge to one mesh a material. `setLevel(k)` sets its lamps. Design: `docs/plans/tarpwrap-lot.md`. |
| `shared/megacity/near/cones.js` | Road cones (`makeCones`), all in one set of instances: body, bands, base, shadow. |
| `shared/megacity/near/wall.js` | The side wall: a painted canvas and its sills, balconies, downpipe and vents. A room behind each window by interior mapping (Tom, 2026-12-06: "Looks good"): lit rooms with a lamp, furniture and a blind or curtains; dark rooms; blue screen rooms that flicker on `wallClock` in `main.js`. |
| `tarpwrap/city.js` | Tarp wrap's own choices for the far city: which districts stand, the props off, the circle kept clear for the wrapped tower. `makeCity(U, keep)` returns `group`, `u`, `update(t)`, `count`. |
| `shared/megacity/city.js` | The Megacity module's door (Tom, 2026-11-30: "a module for these 'Megacity Procedural'"). `makeMegacity(U, keep, { districts, props, seed, clear, land })` folds each model kind to one geometry a LOD, lets each building claim its blocks on the grid, then draws the streets, the buildings by instance and the traffic. It builds all at once, in about a quarter of a second. |
| `shared/megacity/protos.js` | The merger (`builder`), the three LODs (`lodOf(class, level)`, `LOD_BASE`) and the city's one shader (`cityMaterial`). `builder().model(root, limits)` folds a bench model into one lean geometry: boxes, four-sided struts, loose meshes; parts under the limits are left out. LOD 0 keeps the finest parts, LOD 1 the middle, LOD 2 only big boxes, crane chords and every lamp. Each vertex carries its kind: mass, wall with windows, lit sheeting, lamp, road. |
| `shared/megacity/roads.js` | The street grid. `DISTRICTS` sets each district's block size and street width; the blocks double from one district to the next. `makeGrid({ land })` builds a block only where `land(u, v)` holds at its centre (all land when left out). It returns `claim(district, j, k, n)` (a building takes n by n blocks), `blocks(district)`, `roads()` and `xz(u, v)`. `drawRoads(grid, builder)` draws a street on every block edge that no single building covers, with its sodium lamps; call it after all claims. To change the street plan, edit `DISTRICTS`. |
| `shared/megacity/models.js` | Full-detail procedural models for the far city. Cranes (`makeCrane`, `CRANES`): saddle jib, luffing, tall, short. Towers (`makeTower`, `TOWERS`), fifteen: slab, stepped, needle, early, glazed, tapered, core first, twin, fit-out, megatall, diagrid, overhang, stalled, trio, re-clad; each takes 0 to 3 cranes. Every model is in some state of construction (Tom, 2026-11-29). The bench has six kinds; the aim is fifteen variants in each. Mid-rises: see `midrises.js`; this file re-exports them. Giants (`makeGiant`, `GIANTS`): legged, gate, bundle, ziggurat. The toy does not load this file yet. |
| `shared/megacity/midrises.js` | Mid-rises (`makeMidrise`, `MIDRISES`), fifteen: frame, scaffold, steel, car park, precast, balcony repair, timber frame, slip-form cores, podium only, gutted shell, top-down demolition, mast-climber re-clad, modular stack, brick with scaffold, roof extension; each takes 0 to 3 cranes. Shared builders: `scaf` and `ring` (scaffold with sheeting), `mast`, `pierced` (a wall with real window holes). |
| `shared/megacity/giants.js` | Giants (`makeGiant`, `GIANTS`), fifteen: the four in `models.js`, and ring, spire, wall, dish, stack, arch, dam face, tripod, helix, cube frame, mast farm. Each is 500 to 1,300 m and unfinished. |
| `shared/megacity/parts.js` | The shared kit (`makeKit`) for mid-rises, low-rises and works: materials, instanced collectors, and builders (`scaf`, `ring`, `mast`, `pierced`, `shell`, `prism`, `rafters`, `cyl`, `tubeTo`, `digger`); `girder` is a lattice box girder. |
| `shared/megacity/lowrises.js` | Low-rises (`makeLowrise`, `LOWRISES`), fifteen: lifted house, tarped roof, stick frame, gutted storefront, laneway house, walk-up in scaffold, foundation pit, formwork basement, row under re-roof, strip mall refit, shed frame, church in scaffold, portable stack, burnt shell, site office yard. The pit stands 6 m proud: its street level is a block. |
| `shared/megacity/works.js` | Works (`makeWorks`, `WORKS`), fifteen: viaduct piers, bridge deck launch, elevated station, tunnel portal, batching plant, tower silo, substation, transmission pylons, water tower, chimney in scaffold, rail yard gantry, dock crane row, gas holder frame, overpass ramp, pump station. |
| `shared/megacity/vehicles.js` | Vehicles (`makeVehicle`; `STREET`, `TRUCKS`, `PLANT`), three kinds of ten (Tom, 2026-11-30). Street: sedan, hatchback, four-by-four, taxi, police car, ambulance, city bus, trolley bus, garbage truck, tow truck. Trucks: concrete mixer, tipper, flatbed, low-loader, pump truck, water tanker, skip lorry, crane truck, box van, pickup and light tower. Plant: excavator, mini excavator, bulldozer, wheel loader, dump truck, roller, telehandler, skid steer, grader, boom lift. `lineup` builds a whole kind in one row. |
| `shared/megacity/atmos.js` | Props for the air (`makeAtmos`, `ATMOS`), twelve (Tom, 2026-11-30: "atmospheric props ... skylights, sky lasers, emitters ... at least 10"): searchlights, sky lasers, rotating beacon, strobe mast, flare stack, flood tower, steam vents, light screen, welding bay, helipad, tethered balloon, approach lights. Each returns a still `body`, a `live` part and `update(t)`. A beam is an additive cone with its own shader; it takes the city haze and cloud base. The steam is plain translucent balls, not the shared smoke shading. |
| `shared/megacity/rigs.js` | Site machines (`makeRig`, `RIGS`): flat-top and climbing tower cranes, hammerhead, guy derrick, crawler, mobile, gantry, piling rig, concrete pump, hoist mast, and a tower crane coming down. With the four in `CRANES` they make the bench's fifteen cranes. |
| `citylab/` | The bench for the Megacity models (`noindex`), a workbench of its own since 2026-12-06: `citylab/AGENTS.md`. |
| `tarpwrap/main.js` | The scene, the tarp's vertex shader, the rain shaders, the loop, the pointer. The tarp's fragment shader is `tarpFS`, from the near kit. |
| `shared/tarp.js` | The tarp's GLSL as a shared module (Tom, 2026-11-30: "a new module for that tarp shader"): `TARP_WIND` and `TARP`. The hero sheet, the neighbour (`block.js`) and the huge facade (`facade.js`) call it. |

## How it works

- **Sheet.** A grid of 57 by 33 points covers seven bays and four lifts; the bottom lift stays open. Ties pin the sheet at each tube crossing. Within 0.36 m of a tube line (over one point spacing) the sheet cannot pass behind the tube, so no link cuts through it; farther off it may sink 0.3 m toward the wall. A transom stops at the outer standard, behind the sheet. The sheet is cut 3 % wide, so it fills between ties. The cloth kit follows `washline/core.js`.
- **Wind.** `windAt` gives the wind at a place on the face: a steady flow along the face, a slow swell, and long waves that travel downwind. The part that blows at the wall swings between push and suction. Drag on each triangle moves the sheet.
- **Gust.** A front carries pressure at its head and suction behind it. It lives 4.5 s. Four fronts at most are live.
- **Tarp light.** One `ShaderMaterial`. Each lamp lights the sheet from behind with an inverse-square core. The decks keep a lamp's light in its own lift. The tubes cast bars that blur as the sheet lifts off them. The street lamp rakes the outside, so the folds read in the dark parts.
- **Rain.** `shared/precipfield.js` streaks, one instance per drop, lit by the lamps through the tarp and by the street lamp. The rain takes 5.5 m/s of the storm's 13 and swells with the sheet, on the same slow swell (`swellAt` in `sim.js`). It leans with a live gust.
- **Street.** The buildings' line is z = 0. A 3.2 m sidewalk, an 11 m road and a far sidewalk run along x from -70 to 90. Five wooden poles stand on the far sidewalk, 32 m apart, with three wires on the crossarm and one thick cable lower; the wires cross the foreground of the default view. Two poles carry a sodium lamp on an arm. The lamp at x = -23 is the street light that rakes the tarp and lights the rain; it is a real fixture now, not a light out of frame.
- **Lot** (Tom, 2026-12-06: "Too empty", "Low lot", "New, full fidelity"). A construction lot fills the gap right of the block, from x = 10.5 to 34 and 22 m back. Nothing in it stands over about 8 m, so the far skyline stays in the top right. A painted plywood hoarding, 2.44 m tall, runs round it; a weld-mesh gate in the front stands half open, and two loose joints let light out. Behind the fence: wall formwork with props and starter bars, four column cages on footings, two site cabins one on the other with a stair and a walkway, a parked 20-tonne excavator with its bucket on the ground, and a flood tower on a trailer. The ground is wet mud with tyre tracks and puddles, just over the asphalt. The flood is one spot light that ends 21 m out, short of the fence; glow pools give its spill through the gate, and a soft dome gives its light in the rain. The flood, the cabin lamps and the lit windows follow the Dev row Work lamps and the time of day. Nothing moves.
- **Cars** (Tom, 2026-12-06: "Parked cars"; "Looks good"). Two parked cars from `shared/vehicles/` stand in the near lane, 0.2 m out from the kerb: the close-up green sedan by the block's left corner (`rareCar()` gives it on every page; Tom, 2026-12-27: "lets make my car shopw up 1x always vs 3 / 10"; without it, a dark maroon sedan), a dull white van by the lot fence. They face -x, as traffic keeps right. The middle of the block stays clear, so its lit bottom lift shows. `PARKED` in `main.js` holds their kinds, paint and places.
- **Cones** (Tom, 2026-12-06: "Hold the bay"; "Looks good"). Five worn cones from `shared/megacity/near/cones.js` hold the bay between the parked cars, for site deliveries; one lies tipped. Some stand in the kerb-side puddles. `CONES` in `main.js` holds their places.
- **Neighbour.** One block stands on the hero's street, 14 m to its left, built as the hero is and taller: 7 bays and 12 lifts, 26 m to the tarp top. It has two painted side walls with its own windows, a scaffold grid, plank decks, up to eight work lamps and a tarp with a loose hem. `block.js` can place more. Two neighbours on the right were taken out (Tom, 2026-11-30). The rain box is 100 m wide and 44 m tall, so a pan up stays in the rain.
- **Huge facade.** A tower 92 m wide and 236 m tall stands 330 m behind the block, wrapped on two faces. Each face is two triangles. The shader gives every scaffold bay a belly with its own slack, moves it with the same long wind waves, and lights it from lamps placed by hash in patches of work. A gust on the hero tarp goes on to the tower at the tower's scale, and its front crosses at 9 m/s. Far away the fine parts fade to their mean. The tower's front face is a banner: a printed scrim in 8 by 12 great panels, laced edge to edge, lit from the front by floods at the road and the roof, with little light from behind. Its print is a mark with no words, for a company that does not exist: a sigil Z (Tom, 2026-11-30: "the evil sigil on the massive tarp is just a simple Z", then "make it a sigil Z"): a Z cut like a blade, its two points breaking out of a ring, with one red stroke across its stem. The banner billows as real geometry: waves about 100 m long that take most of twenty seconds to pass, up to 4.5 m out, tied at the roof and the sides, freer at the foot. The side face keeps the site sheeting. Dev rows: Wrapped tower, Banner on its front, Banner floods, Banner backlight, Its lamps.
- **Crane shot.** Dev only (Tom, 2026-11-30: "no automatic crane movement either -- static shot"): without `?dev` the camera never moves. Off by default: in Dev the hand moves the camera. With the Dev row Crane rise above 0, the camera rides a crane: 6 s low, a 38 s rise of 5.5 m, 30 s high, 38 s down, 12 s rest. At the top the far skyline stands over the roof. The move eases in and out. Reduced motion holds the low view. The Dev row Crane rise sets the height; 0 holds the camera still.
- **Block.** The roof stands 0.6 m over the tarp's top edge. The side wall is one canvas, painted at load from a fixed seed: stucco, water streaks, joints, windows (three lit), and a patch where the stucco is off. Sills, three balconies, a downpipe and vents are real boxes. The scaffold turns the corner for two bays along the side wall, open and braced, with no tarp yet.
- **Time of day.** Tarp wrap is the test bed for the shared time-of-day modules (bean `stimming-zpn8`). The Dev rows Hour and Day of the year set a moment in Vancouver in 2026. `applySky()` then sets, from `atmosphereAt()`: the sun and the moon in the sky, the clear sky (baked by direction into a 256 by 128 target), a key light on the tarp, the tower and the solid parts, the sky's fill light, the fog colour, and how much the lamps show. The exposure puts a sunlit white sheet just under white; from civil dusk on it stays at the lamps' level. Night light is lifted into view, up to 120 times. The scene's north is -z, so the tarp faces south. Clear sky opens the cloud deck; City glow sets the sodium light on the clouds and in the air.
- **Sky.** A high cloud deck and low torn scud, lit from below by the city. The scud crosses at 6.1 m/s in the full storm, along the same wind as the rain. Fog and the Dev wind slow the clouds as they slow the tarp. `clPhase` gives the downtown glow behind the block. The horizon goes to the fog colour.
- **City.** `city.js` builds a real 3D city on a street grid (Tom, 2026-11-30: "instance all buildings in three d", "a system for a grid based road network that can slot in the interstices of the building"). `roads.js` lays the grid as a fan ahead of the block, in five districts whose blocks double: 55 m from 110 m (low-rises), 110 m to 2 km (mid-rises and works), 220 m to 4 km (towers), 440 m to 7.5 km (downtown), 880 m to 13.6 km (twelve giants). Streets are 9 to 30 m wide. A small building claims one block; a tall one claims a square of two by two, a giant three by three. A street runs on every block edge that no single building covers, with a dashed centre line, sodium lamps on both kerbs and a pool of light at each lamp. A free block holds a plain building with lit windows, or nothing. `protos.js` folds each of 48 model kinds to one geometry, at up to three LODs (Tom, 2026-11-30: "3 building LODs for all of these"). A building's LOD is fixed when the city is built, from the metres of it that one pixel covers: under 0.3 is LOD 0, under 0.9 is LOD 1, the rest LOD 2. The camera stays near the block, so the choice never changes. The city is about 75 draw calls and 1.6 million triangles. A strut or a lamp thinner than a pixel swells to one pixel and dims, so far cranes do not shimmer. The city is tallest right of centre and thin on the left. The cloud takes all above 1.3 to 2.4 km. Traffic runs on the streets (Tom, 2026-11-30: "Vehicles on streets"): about 3,000 vehicles from the bench's street, truck and plant kinds, in both lanes, keeping right, at 6 to 14 m/s; about one in eight is parked at the kerb, half of them in the near streets. The shader drives each one along its own run from the page's clock (`update(t)`), so the traffic costs no work on the CPU and stops when the clock stops. A vehicle loops its run and does not stop at a crossing. The giants' streets stay empty. No crane swings in the far city itself. **Props for the air**: out of the city for now (Tom, 2026-11-30: "Pull props for now"; he found the emitters low quality). `PROPS` in `city.js` is false; set it to true to stand three of each of the twelve props from `atmos.js` on bare blocks and plain roofs again. The bench still shows them. **Distant skyline only** (Tom, 2026-11-30: "take out the intermediaries in the city -- and just have a distant skyline"): `DISTANT` in `city.js` keeps the tower, downtown and giant districts, so the city starts 2 km ahead of the block. The near and mid districts described above are switched off, not deleted: add `'near'` or `'mid'` to `DISTANT` to bring one back. The city is now 78 buildings, about 1,900 vehicles, 49 draw calls and 2.0 million triangles.
- **Fog.** The Settings Fog slider runs the shared `weather(1, { fog })` to fog 1, about 60 m of sight; the street is close, so the toy takes the module's full range. `fogD` adds to the city and tower haze and the rain's air. The street fog (`FogExp2`) matches the fog's light loss at the tarp, 30 m out. The sky goes to the fog colour by `fogD * fogH` straight up. The lamp haze grows with the air's density. The key light dims by `sunK`, and the wind drops by the module's ratio. Fog 0 gives exactly the old values.
- **Haze.** One additive pass over the frame. For each lamp it adds the light that even haze scatters along the view ray, in closed form. The road and the block's box end each ray. A lamp behind the tarp counts as a wide soft patch on the sheet.
- **Falling.** Seven kinds, each a `shared/precipfield.js` preset with a count and a light gain: rain, drizzle, downpour, sleet, snow, hail, none. Snow and sleet flutter; all ride the storm wind.
- **Grain.** Star Chart's film grain, copied as a marked `K1 grain` pass after the tone curve: gaussian, one CSS pixel a grain, a new frame 24 times a second, still while the toy sleeps.
- **Ground.** A mirror copy of the tarp shows through the wet road.
- **Puddles** (Tom, 2026-12-06: "Yes, puddles"; "Looks good"). Fourteen puddles lie in the road where the opening camera sees it, z 3.8 to 10.2. `PUDDLES` in `main.js` holds their places and sizes. A patch on the road's material makes a puddle darker, mirror-smooth and more see-through, so the tarp's mirror copy shows sharp in it. Noise gives each rim an uneven edge; a damp band rings it. A dark floor at y -12 shows only through the puddles, so a puddle does not show the sky below the ground. The floor takes the haze colour, brighter at a low glance. Rain rings the puddles: one drop a 0.45 m cell, in a share that the kind, Rain and the Dev row Amount set. Snow, hail and Rain None make no rings. The rings run on the page clock, so they stop when the page sleeps. The Dev row Puddles scales the puddles from 0 to 1.5.

## Frame loop

| State | Does |
|---|---|
| Input in the last 3 s, or a live gust | Full frame rate |
| Ambient storm | 30 fps |
| 60 s with no input | The storm eases to a stop over 2 s; the loop stops |
| Hidden | The loop stops at once |
| Reduced motion | No loop. The sheet settles in a light wind and one frame holds. A drag or a key runs 110 steps unseen and draws one new frame. |
| Slow frames | After 4 s, 2 s of slow frames drop the pixel ratio to 75 % and halve the rain, once. A held frame rate does not count as slow. |
| Dev frame rate | Auto follows the rows above. 24 and 30 hold that rate always. Unlimited lifts the 30 fps hold on ambient motion. |

## Load and the Windows shader compiler

The D3D11 compiler on Windows is slow on large programs and pays for every function it is given. Three rules keep the load safe:

- **Pruned.** Each program goes through `pruneGLSL()` (`shared/glsl-prune.js`), so it carries only the functions it calls.
- **Split.** The clear sky bakes in four small draws that add up (each light, scattered once and twice), not in one program. The tower's lamp loop is 9 steps.
- **Stepped.** The load compiles one group of programs at a time (sky, tarp, rain, haze, tower, city, block, picture) with `compileAsync` and a breath between. `buildSteps` names each step on the intro, and `loadWatch` stores it. A load that died starts lighter the next time.

Not yet checked on a Windows machine.

## QA

`?qa` puts `__tarp` on the page: `run(sec)` steps and draws by hand, for a pane that throttles frames.

Not yet checked: live frame rate on a real display, reduced motion in a browser setting, phone sizes.

## Left out of the MVP

Street life, sound, time of day, braces on the front face, a tarp on the scaffold return, a share card, a favicon, a designed menu icon.
