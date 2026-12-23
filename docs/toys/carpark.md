<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Robot car park (`carpark/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet |
| Motto | None yet |
| Shelf | Lab, tag "Stimmings Lab", Slate |
| Stage | None |
| Series | None |
| Accent | `oklch(0.80 0.15 95)`, safety yellow |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

Idea 381, group E. Bean `stimming-i9j0`. Plan: [carpark.md](../plans/carpark.md).
A cutaway of a robot parking tower, 10 bays wide, 8 floors high and 4 rows deep (Tom, 2026-12-23: "taller and wider pls"). 292 cars stand side on, on steel pallets, with a few gaps.
Tap a car. The pallets shuffle like a slide puzzle until the car stands at the exit bay. The door rolls up and the car drives out over a turntable to the out lane. The next car drives in, turns round on the table, backs into the bay, and the door shuts.

## Rules

- Big parts move slowly and heavily. Each move eases in and out, with a pause between moves.
- The planner stays pure in `src/tower.ts`, with its test.
- Cars and springs come from `shared/cars.js` and `shared/carsprings.js`, through the typed `src/scene/carkit.js`. An extension goes in the module, with its own bean.
- Every part of a car model is one instanced mesh. The paint is an instance colour. A parked car over 40 m from the camera shows the simple model (`far: true`); a car on the street always shows the fine one.
- A tap meets a hidden box per car, not the fine mesh.
- The camera's point of view is a set of Dev rows (`?dev`). The default bearing is -32, so that the exit door shows (Tom, 2026-12-23).
- A drag turns the tower all the way round, with a soft stop (Tom, 2026-12-23: "Two rows, drag to turn"). The whole tower stays in the picture at every bearing.

## Direction

The cars are real: sedans and hatchbacks, a few small vans, street paints. The wheels roll as a car drives out or backs in. The body stands on four springs: it squats, dips, sways and bounces a little on the street and on the moving pallets, then settles (Tom, 2026-12-23: "elementary suspension physics"). The lean is baked: one kept track for each move and car kind. Physics is a mode in Settings that runs the springs live (Tom, 2026-12-23: "allow for a physics mode too"). The frame is painted steel: H columns, I beams, bare rails, a little rust. Both long faces are open: there is no back wall, and four cars stand one behind another. A pallet can also cross between the rows, over flush rails (Tom, 2026-12-23: "two dimensions"). Worn lift chains run on the columns, on both sides of each row, two to a column, one for each bay beside it; dull yellow guards hold their ends. A bay's chains run in step with its lift and stand still otherwise. The pallets are zinc-grey steel trays with ribbed wheel tracks. Dull yellow arms slide out to the chains for a lift and back in after it. The floor, end walls, roof and street are worn grey concrete: a slab a bay, cast wall panels with tie holes, open joints between pours. The exit door is a steel roller shutter on the outside of the left wall, with a drum box and a dull yellow foot. It rolls up when the pallet stands at the exit and shuts when the new car has stopped; two lanes narrow to the door like a funnel, between pale kerbs with an island in the middle and a worn arrow in each lane (Tom, 2026-12-23: "a bit of an in/out funnelway"). Traffic keeps right. A steel turntable in front of the door turns each car. One car always waits in the in lane, so the tower fills again at once. It stands at a striped barrier with its headlights on; the barrier lifts when the table is free. Each car on the street has two dipped beams and red tail lamps, which go off by day; the next fetch can start while it shuts. It is night. One warm strip lamp a bay hangs at a beam on each floor of each row and lights the cars. Rows share a lit beam line in pairs, so the light has no step between rows. When a shuffle starts, the lamps go off and only the box of the chosen car stays lit; the light goes with the car to the exit. The lamps come back on when the new car has stopped (Tom, 2026-12-23). The boxes that hide the chosen car from the camera fade out, and come back behind it, so a car in the back row shows all the way (Tom, 2026-12-23: "graceful cutaway view"). The steel frame stays. From the side, where the end wall hides the rows, no box fades. The street gets only weak moonlight. An amber beacon on the exit door's drum box turns while the tower, the door or a car moves: one turn in 2 s. Its beam sweeps the street and the left wall, then fades out. A light haze hangs in the air: it glows softly round the lamps and shows the beacon's beam. It drifts slowly while the tower moves.
Film is a Look in Settings: 30 frames a second, a light blend, a shutter blur on a turn, grain, colour split and halation (Tom, 2026-12-23: "lets bring film mode ... on here as well (shared fx)"). The intro always plays in Film. Lively is the default after it.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `Fetch` (F): fetch a random car. `Reset` (R): a new tower |
| Slider | None |
| How to play | Click a car, drag, left and right arrows, Home, F, R |
| Settings | Suspension: Baked or Physics. Performance: Look, Lively or Film. Quality and Reset |
| Dev (`?dev`) | Tower: slide, lift, cross and pause times; door, barrier, drive out, drive in and back in times, and the turntable's speed. Cutaway: fade, opening width and height. Suspension: spring rate, dampers, centre of mass. Steel: paint brightness, rust chips, reflections. Concrete: brightness, stains and wear, relief. Light: lamps, lamp bounce, lamp fade, beacon, beacon turn, headlights, key, sky fill, car reflections. Daytime: hour. Haze: light, drift, and the shared Rushing fog rows. Picture: exposure. Lens and Film: the shared rows. Camera: bearing, distance, height, look along, look at height, lens, fit width |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | A car: fetch it. A tap goes past a car that the cutaway hides. A tap during a run waits in a queue of one |
| Drag | Turns the tower: the stage width is half a turn. A release throws it on a little |
| Keys | Enter or F: fetch a random car. Left and right arrows: turn 30 degrees. Home: the front again. R: a new tower |
| Wheel, pinch, tilt | Nothing |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three |
| Importmap | Word for word |
<!-- /gen:stack -->

A lit tower with depth and a camera that turns round it is a Scene; a few hundred pallets need no GPU sim.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `onReducedChange`, `pageReady`, `reduced`, `stage`, `whenVisible` |
| `shared/detail.js` | `detail`: the pixel ratio and the slow-frame steps |
| `shared/intro.js` | `intro` |
| `shared/cars.js` | `CARS`, `makeCar` with `rig: true` and `far`, `swayMatrix` |
| `shared/carsprings.js` | `bakeRide`, `addTrack`: the baked lean. `makeRide`, `stepRide`: the live springs. `SPRINGS`, `stillSway` |
| `shared/daytime.js` | `dayAt`: the moon or sun colour and level, and when the lamps are on |
| `shared/devrows.js` | `moduleRows`, `readRows`: the Daytime hour row and the Rushing fog rows |
| `shared/fogvolume.js` | `RUSH_FOG`, `RUSH`, `rushUniforms`: the haze's density and march |
| `shared/film-gl.ts` | `makeFilm`: the Film look. Its values start from `FX_PRESETS.carpark.film` |
| `shared/film.ts` | `filmClock`: the 30 frames a second |
| `shared/film-dev.js` | `filmRows`: the Lens and Film rows |
| `shared/smoke.js` | `SMOKE`: `smPhase`, how the haze scatters the beam |
| `shared/volnoise.ts` | `volTex`: the haze's 3D noise |
| `shared/surfaces-gl.ts` | `makeSurfacesGL`: `sfMetal` on the frame, guards and lift arms, `sfSteel` on the rails, chains, shafts, pallets and door, `sfConcrete` on the floor, walls, roof and street |
<!-- /gen:shared -->

Three.js addons: `RoomEnvironment`, the room that the cars and the steel mirror; `FullScreenQuad` for the haze passes.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 62 | The page |
| `src/main.ts` | 51 | Boot |
| `src/setup.ts` | 36 | Stage, canvas, renderer, intro |
| `src/state.ts` | 9 | Frame loop state |
| `src/loop.ts` | 102 | Frame loop and draw |
| `src/film.ts` | 60 | Film: on or off, its beat, its last frames, the Look setting |
| `src/view.ts` | 62 | Camera, its turn, and canvas size |
| `src/input.ts` | 93 | Tap, drag and keys |
| `src/tower.ts` | 192 | Slot grid, planner, clock (pure) |
| `src/park.ts` | 29 | The live tower |
| `src/lane.ts` | 29 | The two lanes and the turntable's place (pure) |
| `src/run.ts` | 283 | One fetch |
| `src/scene/world.ts` | 27 | Scene, camera, key, fill and rim lights |
| `src/scene/lamps.ts` | 171 | The strip lamps and the light levels by hour |
| `src/scene/dims.ts` | 23 | The tower's sizes (pure) |
| `src/scene/build.ts` | 63 | The concrete: floor, walls, roof and street |
| `src/scene/steel.ts` | 125 | The steel frame and rails |
| `src/scene/chains.ts` | 93 | The lift chains, guards and drive shafts |
| `src/scene/pallets.ts` | 76 | The pallets and their lift arms, instanced |
| `src/scene/lanes.ts` | 65 | The kerbs, the island, the arrows and the turntable |
| `src/scene/gate.ts` | 32 | The barrier: a post on the island and a striped arm |
| `src/scene/heads.ts` | 97 | The headlights and tail lamps of the cars on the street |
| `src/scene/door.ts` | 43 | The exit door |
| `src/scene/beacon.ts` | 100 | The warning beacon and its beam |
| `src/scene/haze.ts` | 211 | The haze: depth, march, blur, and the layer over each material |
| `src/scene/env.ts` | 8 | The room to mirror |
| `src/scene/cut.ts` | 58 | The cutaway: which boxes fade, and the grain that fades them |
| `src/scene/cars.ts` | 234 | The cars, instanced, their paints, tap boxes and lean |
| `src/scene/carkit.js`, `carkit.d.ts` | 9 | `shared/cars.js` and `shared/carsprings.js` with strict types |
| `src/ui/bar.ts` | 163 | Bar spec |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Depth | Half size, 24-bit depth | `MeshDepthMaterial` | Gives the haze its far end |
| Haze | Half size, half float | `RUSH_FOG` in a `ShaderMaterial` | Marches 14 steps through the tower, and through the street while the beacon is on |
| Blur | Half size, half float | `ShaderMaterial` | A 4 x 4 blur that respects depth hides the step jitter |
| Scene | Screen | `MeshStandardMaterial`; `MeshPhysicalMaterial` for paint | The tower with one shadowed key light, 320 strip lamps and the beacon, ACES tone map; the cars also mirror a room |
| Film | Screen | `shared/film-gl.ts` | Only in the intro and in the Film look: blurs a camera turn, blends the last frame in, then adds grain, colour split and halation |

The lamps are not 320 lights. `lamps.ts` replaces the point-light part of three.js's `lights_fragment_begin` chunk: each pixel takes the two strips nearest to it on its own floor and row, each at its own level. The levels of two rows mix on their border. In a dark box the mirrored room goes dark too. `beacon.ts` replaces the spot-light part of the same chunk with a tall, narrow beam that the left wall stops. `heads.ts` adds the headlights to that chunk: one `SpotLight` a car, drawn as two dipped beams.
Each material reads the blurred haze and lays it over itself before the tone map, so the screen keeps its antialiasing. A far sheet does the same for the background.
`cut.ts` gives each box a level from 0 to 1. The `gone` attribute carries it to the cars and pallets, whose pixels drop out in a fine grain. A box at 1 leaves the draw, so it also leaves the shadows and the haze's depth.
Film gets the camera and the haze's depth picture, so a turn of the tower blurs each surface by its own distance. A car that moves alone does not blur. The toy names no light, so lens dirt and flares that need a named light do not show.
The rig of `shared/cars.js` turns the wheels and leans the body in the vertex shader. Each instance has one `ride` attribute: the distance rolled, then the body's height, pitch and roll. The shadow pass reads it too.
`run.ts` lists each move as it begins, with the car's place over time. In Baked, `cars.ts` runs the springs over that move once, at 60 steps a second, and keeps the track; new times or springs bake again. Tracks that overlap add up. In Physics, it feels the push from each car's change of place in every frame.

### Uniforms

Two `PointLight` objects carry the lamp values: the strips' colour and reach, and the bounce. `lampOn[80]` holds the level of each strip, four to a vector, and `lampShare` how much of the indoor light the lamps give at this hour; all materials share both arrays. One `SpotLight` carries the beacon; at rest its intensity is 0. `haze.ts` passes the same colours to the march, with the camera matrices, the depth picture and the shared fog's `uRf*` values.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail` from `shared/detail.js`, at the shell's caps |
| Slow-frame step | Three rungs: pixel ratio 1; haze at a third of the size; shadows every third frame while the tower moves |
| Idle | The loop stops when no pallet, no car, no body on its springs and no camera moves, the beacon is out and the lamps are steady. Film draws three more frames to clear its trail, then its grain stands still |
| Reduced motion | Each move shows at its end, with no travel; the lamps still fade; the bodies do not lean; a drag turns with no ease and no throw; the beacon's beam and the haze stand still; Film does not draw |
| Start-up | Shell default. A build error or a failed module shows the fail line |
| Lost context | The page loads again, because the baked surfaces and the haze noise are gone |
| Measured | 292 cars in a shuffle, 1814 x 1820 px, in-app pane on a shared computer, 2026-12-23: 186 draw calls and 3.3 million triangles a frame (7.3 million with fine cars only). The free loop runs at 8.5 ms a frame (median) and 33 ms at p95; the pane was hidden for a part of that run, so measure again. A plan takes 32 ms, 100 ms at most. A shuffle takes 66 s, 122 s at most |

## State and storage

| Key | Holds |
|---|---|
| `stimming.carpark.lean` | Suspension: `baked` or `live` |
| `stimming.carpark.look` | Look: `lively` or `film` |
| `stimming.carpark.*` | Dev row values. `applyStored` in `src/ui/bar.ts` gives them to the toy at boot |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/carpark-tower.test.mjs`: every pallet reaches the exit with legal moves, plans are fast, runs stay short, timed moves never share a slot, and the lanes run on without a jump.
`tests/carsprings.test.mjs`: the springs settle, stay inside their stops, act the same at any frame rate, and a baked move plays the same lean as the live springs.

## Known issues

- Two lifts at once in one bay share its chains: about 1 lift in 100. The chains then run at the sum of both.
- The lift arms pass through the rails and the front beam as a pallet crosses a floor line.
- The lamps, the beacon and the headlights cast no shadows, so a car does not shade the wall behind it.
- No favicon yet: `tools/favicons.mjs` launches a browser, so Tom runs it.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/carpark.md` |
| Version | None |
