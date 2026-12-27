# East Van (`eastvan/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet |
| Motto | Look up from your phone for this bit. |
| Shelf | Lab, tag "Stimming Lab" |
| Stage | Alpha |
| Series | East Van (`eastvan`, East Van) |
| Accent | `oklch(0.78 0.11 30)` |
| Sound | No |
| Legacy build | No |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A diorama of East Vancouver in Toy-town 3D: a house, its yard, the back lane and a block of Commercial Drive at East 4th Avenue. Poke everything; nearly every object reacts. The last stop, the View, is a real alley that looks at downtown and the mountains, with an Hour and a Weather control. It takes no pokes.

## Rules

- Every asset download needs Tom's yes first. Before each batch, list the file, the source, the size and the licence.
- Every asset gets a row in `eastvan/CREDITS.md`: file, source URL, author, licence, date.
- City data on screen needs its licence credit on the page.
- Build on `eastvan/index.html`, `town.js`, `lens.js`, `lot.js` and `modules/`. The looks lab (`looks.html`, `looks-lot.js`) stays frozen.
- `eastvan/postcard/` is a separate study. Its own session works on it.

## Direction

- Toy-town: true 3D on a plinth, flat colour, an ink edge line. Full force.
- Paper theatre and Print poster wait for later.
- Smooth and stylistically interesting.
- The main verb is poke: nearly every object reacts.
- The house and the alley are archetypes from real East Van parts. One block is real: Commercial Drive at East 4th Avenue.
- Public assets only: open city data, CC0 models, CC0 textures and sound.

## Controls

<!-- gen:bar -->
To write.
<!-- /gen:bar -->

## Renderer and libraries

<!-- gen:stack -->
To write.
<!-- /gen:stack -->

## Shared modules

<!-- gen:shared -->
To write.
<!-- /gen:shared -->

## Files

<!-- gen:files -->
The toy loads its baked city data from `data/drive.json` and `data/lidar.json`. Their bake scripts and raw inputs are removed; the source notes remain in `eastvan/CREDITS.md`.
The View's first blockout (`stimming-fyt4`) loads `data/view.bin` (the Drive) or `data/view-1.bin` to `view-5.bin` (the spots on trial) through `viewdata.js`. `bake/view.mjs` writes it. `view.js` builds the scene; `spike-view.html` shows it. `spike-vista.html` lists the best alley views from `bake/vista.mjs`. `spike-map.html` is the top-down map; `bake/map.mjs` writes its `data/map.json`.

The View is stop 6 of the walk (key 6, `?at=6` or `?at=view`). `openAlley(root)` in `alley-view.js` builds it on the first visit, with a canvas and a WebGPU renderer of its own; `alley-view.css` holds its look. The walk's loop sleeps while the View shows, and the View draws nothing while the walk shows. Its three credits stand on the picture. `spike-alley.html` shows the View alone, for work on it. With `?dev`, the Dev rows show in both.

The alley diorama (in work, `stimming-ivh5`): `alley.js` loads `data/alley.bin.gz`, and `alley-paints.js` gives the shared Surfaces (`shared/surfaces-outdoor.ts`) this place's own numbers. The shared Screen light (`shared/screenlight-tsl.ts`, GTAO) gives the soft shade under eaves and in corners, and smooths the edges over 48 frames; then the page rests. Plants take no soft shade. A leaf paint's `up` turns its normals to the sky, so the lawn takes one even light. Small garages line both sides of the alley; `PLACED` in `build.py` holds the ones the eye sees first, and rules make the rest. `blender/kit.py` holds the full-detail parts (boards, shakes, stucco or house wrap; gable, hip or flat roofs; plank or panel doors). The thirteen garages of `PLACED` use them, each with its own look, and `blender/stage.py` shows them alone. `blender/houses.py` draws the houses within 115 m, six kinds with two or three looks each: the Vancouver Box, the gabled workers' house, the craftsman bungalow, the Vancouver Special, the postwar stucco house and the new duplex. `FIRST_HOMES` in `build.py` picks and lifts the first ones. The kit also holds six kinds of fence (old planks, cedar with lattice, dark slats, pierced blocks, reeds, chain link), garden gates, the city bins, the blue boxes for cans and glass, and the yellow bags for paper. Downtown's windows come from the shared `towerWall`: rooms with lamps and blinds near, points of light far away. `bands()` in `build.py` splits each tower wall into upright bands, as Vancouver's towers have them: plain concrete shafts, glass, balcony stacks, square windows or long window rows. A band thinner than about a pixel is left out. From 60 m to 900 m, `pack.py` also leaves out detail thinner than a pixel. Harbour Centre is built after photos: a beige grid of square windows, a cone, two dark bands of glass, and a mast with four drums. The asphalt is old and dry: Surfaces' Fade at 90 % and Standing water at 0, from `FX_PRESETS.eastvan`. What stands in a real lane: `docs/research/east-van-alleys/what-stands-in-a-lane.md`. Blender gives shapes only: all light comes from the shared modules (Tom, 2026-12-26). To make the file again, run `blender/build.py`, `cut.py` and `pack.py` in that order; each names its own command. The pickup on the lawn is the shared one (`makeCar()` of `shared/vehicles/car.ts`, kind `pickup`), with old coats from the shared Surfaces. `place()` in `build.py` sets where it stands, and `pack.py` writes that to the file's `places`. The knobs of Vehicles belong to its WebGL2 kit, so they do not show here. The junk is in `junk.py`: a mattress and two tyres at the white garage, a concrete pipe and a pot of stones by the left garages, a round traffic mirror, a tarp over a load in the pickup's bed, and a torn tent carport over the free pad, with a road-name board. The sedan can park under the tent. The green compact sedan (Tom's car, kind `compact`) stands in the alley on every visit. `pickSpot()` picks one of nine free spots and a way to face by chance; the spots are `SPOTS` in `build.py`. `?spot=0` to `?spot=17` pins one. Its near model adds 2.0 MB (gzip) and 212k triangles. The shared flake paint is WebGL2 only, so plain metal paint stands for it here. `hour.js` holds the hour: the real sun and moon over Vancouver on 8 May 2027 (`shared/sunmoon.js`), and how exposure, white balance, sky light and lit windows change with the sun's height. The Hour control has five named hours and a slider; Golden is the start, and keeps the look that Tom approved. `dayClock()` eases the change, `makeSkyWeather()` hands the signals on, and `?hour=` takes a name or a number. The moon is drawn at twice its size, and it gives more light than a real thin moon. The poles line the right side of the lane (Tom, 2026-12-27: "may wanna move the poles to the other side of the alley"). They stand in the gaps between the garages, and the first one stands behind the pickup. The power lines and the house drops are curves in Blender; `pack.py` writes their points, and `joinLines()` in `alley.js` makes them flat strips that turn to the eye. A far wire keeps one pixel of width and gets paler. A house drop ends on a wall that it reaches with no garage in its way. The wires cast no shadow. Two street lamps and two garage lamps give real light: Blender marks each one as a place (`lamp street 0`, `lamp door 0`), and `hangLamps()` hangs a spot light there. Only the nearest street lamp casts shadows. Two more (`lamp corner`) stand on the first cross street and on the Drive. A paint with `lamp` comes on at dusk with them: bulbs, street lights and the evening windows. Daytime's Lamp fade-in sets how fast. `weather.js` holds the weather: four named skies (Clear, Clouds, Fog, Rain) on `makeConditions()`, and how each one changes the picture. The Weather control stands beside the Hour control, and `?sky=` takes a name. Clear holds no cloud and keeps the approved look. The Cloud deck (`clouddeck-tsl.ts`) draws the sky's cloud, its shadow on the land and its share of the fill light. `air.js` places the rain (`precipfield-tsl.ts`), and the fog on the inlet (`fogvolume-tsl.ts`), which starts 1.5 km away. Rain fills the low middle of the lane through Surfaces' Standing water, and Fade goes down, so the asphalt goes dark. The shared Water module (`water-tsl.ts`) lays the rain's rings in the puddles, and Screen light's Mirror shows the houses, the poles and the cars in them. The Mirror stays in the graph in dry weather with rays of no length, because a switch builds every material again and stops the picture for seconds. The edges of the lane take no film of water yet: the shared Wet ground has no WebGPU half. Roofs, walls and grass do not look wet yet. Five streets cross the alley, 94 m to 519 m from the eye; the second one is the Drive. The two lots before the first street and before the Drive are open ground (`OPEN` in `build.py`), so both streets show. `alley-traffic.js` runs the traffic: the drivers are `shared/trafficsim.ts`, and the cars and the trolleybus are the far models of `shared/vehicles/`. `STREETS` holds how often a car comes and how fast; `pack.py` writes the lanes as `streets`. The bus passes on the Drive about once a minute. The lights of the cross streets reach only the streets (`road`, `walk`) and the cars, through `lightsNode`: one more lamp for the whole scene costs about 10 ms a frame. The headlamps' light goes with one car on each of the two near streets. The traffic and the weather move for 60 s after the last touch. The weather draws 1.4 pixels for each CSS pixel or less; the traffic alone lowers the pixels only in a large window; then the page rests in full sharpness. With reduced motion nothing moves. `?dev` shows the camera, light, Daytime, Weather, Cloud deck, Surfaces, Screen GI, Screen reflections, Water, Traffic and Drivers rows, `?bench` measures, `?gl` takes WebGL2.
<!-- /gen:files -->

## Render pipeline

To write.

## Sound

To write.

## Quality and performance

To write.

## State and storage

To write.

## Attributions

To write.

## Tests and QA

To write.

## Known issues

To write.

## Legacy build

None.

## History

To write.
