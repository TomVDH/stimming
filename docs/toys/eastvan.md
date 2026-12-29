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

The toy runs on a local server only: `LOCAL_ONLY` in `tools/assemble-site.mjs` keeps it off the public site (Tom, 2026-12-28). The postcards in `eastvan/postcard/` stay public.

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
| Control | What it does |
|---|---|
| Place (keys 1 to 6), left and right arrows | House, Yard, Lane, Run, Drive, View |
| Solo (S) | Shows one stop alone; stops 1 to 5 |
| Click or tap | Pokes an object; stops 1 to 5 |
| Drag | Turns the camera; in the View, a small look round |
| Time of day (View) | Dawn, Noon, Golden, Dusk, Night; Hour slides through the whole day |
| Weather (View) | Clear, Clouds, Fog, Rain |
| Weather (View, Dev) | [Shared weather controls](../guides/weather.md#tune-the-connected-effects), transition time, editable presets and JSON. Fog tunes the inlet. Atmosphere tunes near air. Water controls the lane's rain rings. |
| Weather sequence (View, Dev) | [Two timed skies](../guides/weather.md#play-a-weather-sequence) and a return to Storm and Fog. Fade time replaces Transition time during playback. The sequence freezes when the View rests. Picking a sky on the bar stops it. |
| Settings | Quality |

`?at=1` to `?at=6` opens a stop, and `?at=view` the View. In the View, `?hour=`, `?sky=`, `?spot=`, `?gl` (WebGL2), `?bench` and `?dev` also work.
Direct local previews of the View start in Dev. Add `&play` instead of `&dev` for the visitor controls.
<!-- /gen:bar -->

## Renderer and libraries

<!-- gen:stack -->
| Part | Renderer |
|---|---|
| Stops 1 to 5 | three.js on WebGL2, and GSAP |
| The View | three.js WebGPURenderer through `shared/backend.ts`; WebGL2 where WebGPU is missing. A canvas of its own, loaded on the first visit |
<!-- /gen:stack -->

## Shared modules

<!-- gen:shared -->
The View draws with these. Each has a Shader bench card or a front in `shared/`, and its rows in the Dev sheet, but for the ones marked *:

| Module | For |
|---|---|
| `daytime.js`, `sunmoon.js` | The hour, the sun and the moon |
| `conditions.ts`, `system-skyweather.ts` | Weather, and one set of signals for the sky, the clouds, the rain and the fog |
| `atmosphere-tsl.ts` *, `sky-tsl.ts` * | The sky, the stars and the town's glow |
| `clouddeck-tsl.ts` | Clouds, and their shadow on the land |
| `precipfield-tsl.ts` *, `fogvolume-tsl.ts` * | Rain, and fog on the inlet |
| `water-tsl.ts` | The rain's rings in the puddles |
| `surfaces-outdoor.ts` | All paints, walls and ground |
| `screenlight-tsl.ts` | Soft shade (GTAO), the wet mirror, smooth edges |
| `grade-tsl.ts` | Tone mapping and colour; its rows stand in the Dev groups Colour grade |
| `trafficsim.ts` | The drivers |
| `farlights-tsl.ts` | The town's far lamps, and the twinkle of far lamps and windows |
| `reflectprobe-tsl.ts` | What the green sedan mirrors: the garages, the fences, the poles and the lamps round it |
| `three-post-tsl.ts` * | Bokeh, for the soft distance; its two values stand in the group Distance blur |
| `vehicles/` * | The cars and the trolleybus |
<!-- /gen:shared -->

## Files

<!-- gen:files -->
The toy loads its baked city data from `data/drive.json` and `data/lidar.json`. Their bake scripts and raw inputs are removed; the source notes remain in `eastvan/CREDITS.md`.
The View's first blockout (`stimming-fyt4`) loads `data/view.bin` (the Drive) or `data/view-1.bin` to `view-5.bin` (the spots on trial) through `viewdata.js`. `bake/view.mjs` writes it. `view.js` builds the scene; `spike-view.html` shows it. `spike-vista.html` lists the best alley views from `bake/vista.mjs`. `spike-map.html` is the top-down map; `bake/map.mjs` writes its `data/map.json`.

`index.html` holds the page: one Signal Stim bar for all six stops, and the shared Dev sheet (`?dev`). The walk's loop sleeps while the View shows, and the View draws nothing while the walk shows. `openAlley(root)` in `alley-view.js` builds the View on the first visit, with a canvas and a WebGPU renderer of its own. One line on the picture names the sources; the Credits page holds the full lines. `spike-alley.html` sends old links to `?at=6`.

### The View's files

| File | Holds |
|---|---|
| `alley-view.js`, `alley-view.css` | The stop: canvas, light, drawing loop |
| `view-resolution.js` | Adjusts the pixel ratio for moving pictures |
| `view-dev.js` | Every value that the Dev sheet can change, with its row; no renderer |
| `alley.js` | Loads `data/alley.bin.gz` and builds the scene, the sky, the lamps, the sedan and the pickup |
| `sedan-drive.js` | Measures the asphalt under each tyre and moves the sedan |
| `alley-paints.js` | This place's own numbers for the shared Surfaces |
| `alley-traffic.js` | The cars and the trolleybus on the cross streets |
| `hour.js`, `weather.js` | What each hour and each sky change in the picture |
| `air.js` | Where the rain falls, and the fog on the inlet |
| `blender/build.py` | The whole scene; `kit.py` (garages, fences, bins), `houses.py` and `junk.py` are its parts |
| `blender/cut.py`, `blender/pack.py` | Leave out what the eye cannot see, then write `data/alley.bin.gz` |

The full source is `East Van Vista.blend` in the Proton Drive assembly `# 1656`. Keep each iteration beside it. `leafcards.py grow` takes that master, bakes `shared/tex/leaf-card.png` and saves a new full scene. `sprigs.py plant` takes the Shore iteration and changes the yard trees; `sprigs.py city` then changes the town's. `build.py` in `houses` or `garages` mode replaces the named geometry and service wires in a copy of the previous iteration. `cut.py` takes the full iteration, keeps card trees whole and looks through their gaps. Run `pack.py` on the cut copy. Each script names its own command. `blender/stage.py` shows one garage alone.

### How the View is made

Blender gives shapes only. All light comes from the shared modules (Tom, 2026-12-26).

**The place.** The eye stands in the alley between Venables and Adanac, 94 m east of Salsbury Drive, and looks west. The line and the slope of the alley, downtown, the port and the mountains come from data. The garages, the houses along the alley and the junk are arranged for the picture. What stands in a real lane: `docs/research/east-van-alleys/what-stands-in-a-lane.md`.

**Garages and houses.** `PLACED` in `build.py` holds the thirteen near garages, each with its own look; rules make the rest. `houses.py` draws seven kinds of houses within 115 m: the Vancouver Box, the gabled workers' house, the craftsman bungalow, the Vancouver Special, the postwar stucco house, the new duplex and a raised house with a glazed sleeping porch. `FIRST_HOMES` picks the first ones and sets their basement heights. On the right, low houses stand before the seventh lot, and the tall ones start there, so the harbour and the mountains show (Tom, 2026-12-28: "move the tall houses to the right of the scene just a couple of slots down").

`kit.py` fits the garage doors to the existing aprons. The first pair on the right has a steep red gable with green swinging doors and a metal window hood, then a low blue garage with horizontal cedar slats and four panes. A hip roof covers the cream double doors beyond. The doors, panes and trim use the existing Surfaces paints.

**Poles and wires.** The poles line the right side of the lane (Tom, 2026-12-27: "may wanna move the poles to the other side of the alley"). They stand in the gaps between the garages. `pack.py` writes the wires as points, and `joinLines()` in `alley.js` makes flat strips that turn to the eye. A far wire keeps one pixel of width and gets paler. The wires cast no shadow.

**What shows.** The Scene group of the Dev sheet shows or hides eleven sets: the two cars, bins, junk, the tent, weeds, petals, asphalt patches, power lines and the wires to the houses. `SETS` in `pack.py` names them. Junk, the tent, petals on the lane, asphalt patches and the wires to the houses start hidden, for a calm picture (Tom, 2026-12-27: "let's also clean up the scene", then "Hide the junk and tent"). Roofs past 115 m have rows of uneven tone and a pale ridge, so they do not run into each other.

**Downtown.** It stands at its true place and size (Tom, 2026-12-27: "lets make dwntown realistic size"). Only the far shore is composed: past 5.2 km it swings 13° to the left, and its peaks stand up to a third taller. `bands()` in `build.py` splits each tower wall into upright bands, as Vancouver's towers have them: plain concrete, glass, balcony stacks, square windows or long window rows. The windows come from the shared `towerWall`. Harbour Centre is built after photos. Tower bands thinner than about a pixel are left out. From 60 m to 900 m, `pack.py` also leaves out detail thinner than a pixel.

**Cars.** The pickup on the lawn is the shared one, with old coats. The green sedan (Tom's car, kind `compact`) starts in one of nine spots, facing either way. `&spot=0` to `&spot=17` pins a pose. Its near model adds 2.5 MB (gzip) and 262k triangles. It is the model of 2026-12-28, 15:19. `greenSedan()` in `alley.js` calls the shared `makeCompact()` of `vehicles/compact-tsl.ts`, which brings the model, the paint, the glass, the wear and the lamps; the coat of the front's defaults is the thin, dull one of this scene. The car mirrors the real lane (Tom, 2026-12-28): the shared Reflection probe captures it from the car's place, in seven frames. It captures again when the hour, the light, a part or the spot changes, and every 0.4 s on the drive. Until the first capture, a small sky with a dark low part stands in. The other cars and the sedan itself do not show in it. Dev: Reflection probe. A temporary Dev group, Green sedan: trial look, moves the shine and the metal of the paint and the windows (Tom, 2026-12-28); it goes when the values are picked. It keeps its contact patch when parked, with a small one under each tyre. The glow of its cabin lining follows the sun.

**Drive downhill.** Open `?at=6&spot=drive` (or `&spot=18`). In Dev, Green sedan → Play starts or repeats the drive. Park returns the sedan to the selected spot. The camera stays free. The sedan starts 7 m down the alley, plus any forward camera offset, reaches 16 km/h and brakes to a stop at 170 m, before Commercial Diversion. Reduced motion holds it at the start.

The wheels follow two tracks sampled every 5 cm from the pavement triangles. The shared `vehicles/springs.ts` moves the body at 120 steps per second. Vehicles: Car springs sets bounce, damping and centre of mass. The moving car uses the shared contact patch. Only the parked car casts into the cached shadow maps.

**Cross streets.** Four streets cross the alley where the map has them. Salsbury Drive crosses at 94 m in the real place; the View leaves it out, so the alley runs on for 184 m (Tom, 2026-12-27: "I'd like the alley to be longer before the first cross street"):

| Metres from the eye | Street | In the View |
|---|---|---|
| 184 | Commercial Diversion | The busy one, with the trolleybus and its wires; the code calls it `drive` |
| 249 | Commercial Drive, its quiet north part | Side street |
| 415 | Woodland Drive | Side street |
| 519 | McLean Drive | Side street |

Only their places come from the map. The widths, walks, parked cars and lamps are archetypes, and `STREETS` holds the traffic as cars an hour, a usual speed and a group size, with `HOURS` for the time of day. Commercial Diversion runs at about 48 km/h with 430 cars an hour in each lane at the evening peak, in groups from its traffic lights. The other three are local streets at about 30 km/h with 22 to 28 cars an hour in each lane. The speeds follow the limits on the map (50, and 30 on the two bike streets); the counts are estimates, held under Vancouver's own aim for bike streets (under 50 cars an hour at the peak, both ways). A trolleybus passes each three to five minutes. Cars and Speed in the Dev sheet scale them. The two lots before the Diversion are open ground (`OPEN` in `build.py`), so the street shows. The drivers are `shared/trafficsim.ts`; the cars and the trolleybus are the far models of `shared/vehicles/`.

**Hour.** `hour.js` holds the real sun and moon over Vancouver on 8 May 2027 (`shared/sunmoon.js`), and how exposure, white balance, sky light and lit windows change with the sun's height. Golden is the start, and keeps the look that Tom approved. `?hour=` takes a name or a number. The moon is drawn at twice its size, and it gives more light than a real thin moon.

**The town before downtown.** `streets.mjs` writes the real streets (OpenStreetMap) to `out/streets.json`. `build.py` lines them with trees out to 3.3 km, puts machines on the large flat roofs, and marks 2,570 far lamps: street lamps, dock floodlights, houses on the North Shore and red beacons. Their places on the streets are regular, not surveyed. A lamp stands a little higher than a real one, so the trees do not hide them all.

**Camera.** With `?dev` the camera walks: W A S D, Q and E for height, Shift to go faster; a drag turns it freely, and the wheel sets the lens. The Dev group Camera holds the same values, five shots, and Copy. `REACH` in `view-dev.js` holds how far it goes: 18 m down the alley and 4 m up. `cut.py` keeps what eleven places in that space see; farther out, walls would miss their backs. Without `?dev` the drag is a small look round.

**Roofs.** `roof.py` models one tile of three-tab shingles, 2.44 by 2.28 m, and bakes it to `shared/tex/shingle-tone.jpg` and `shingle-form.jpg` (own work). `shingles()` of the shared Surfaces draws the roofs from it, with the widest anisotropic filter, stains that hide the repeat, and moss that fills the joints first. Open `eastvan/blender/out/roof-shingles.blend` in Blender to tune the tile, then run the bake again.

**Picture.** Over the light, in order: fog, distance blur, far lamps, rain, bloom, grade, then Film and the lens flares. Each has a switch in the Dev group Switches, and its values in `FX_PRESETS.eastvan`.

**Bounce light.** Off at first; a Dev switch. It takes the place of the soft shade, costs the most, and turns the puddle mirror off: one pass cannot hold both.

**Tone mapping.** `GRADE` in `view-dev.js` holds the shared Grade at the golden hour, with AgX as its curve; the hour and the weather add to it. With a film stock as the Medium the shared curve steps aside, for the stock has its own.

**The slope.** The alley falls up to 18 %, and garage floors are level. `lane_at()` in `build.py` bends the asphalt's edges to meet each floor, `bank()` lets the yards fall in one easy slope, and `yard()` makes a terrace for each house. The garage loop writes the fronts to `fronts.json`; when they move, `build.py` stops and asks for a second run.

**Yard trees.** `grow()` in `build.py` sets the 136 planting sites. `leafcards.py grow` raises 28 of them above 8 m, and `leafcards.py shore` lowers four to clear the waterfront from the alley entrance. `sprigs.py plant` then takes the Shore iteration and puts a new tree at each site, at the same height. Moving the camera leaves the trees fixed.

The new trees come from four detailed models that Tom supplied (Jungle Jim, CC BY 4.0). `sprigs.py bake` turns one model into four sprigs on one sheet, `shared/tex/leaf-sprigs.png`, and each model into three levels: near (up to 90 m from the walk, 980 triangles), middle (up to 260 m, 374) and far (155 to 222). Two shapes take plain leaves and two take warmer ones. Deep cards take a darker paint, and some cards at the rim are new growth. The normals of the cards point out of the crown, so the shared Leaf cards shade it as one round shape. The shared Surfaces card and the View's Dev sheet set Crown shade, Leaf rim and Leaf density. The mask cuts both the leaf and its shadow.

**The town's trees.** `sprigs.py city` puts a light tree in the place of each leaf, bud and blossom tree of the town, at the same height: 15 cards within 950 m and 8 beyond, on one flat trunk. The cards look at the alley, so few of them fill a crown. The foot of a crown is dark and some of its top is new growth. About one tree in eight is in blossom. The conifers keep their own shape. For the engine, run it on the cut copy: the old opaque crowns tell `cut.py` what the eye sees.

**Transformers.** `CANS` in `build.py` names their poles. A pole with a street lamp has none, so the arm is free.

**BC Place.** At dusk its wall panels turn blue, its roof glows and its 36 masts carry a light.

**Scotia Tower.** `scotia_tower()` in `build.py`: the map's plan and height, dark bronze glass, white corners and the red mark, after photos.

**Haze.** Four layers, all in the Dev group Haze and distance: Haze in the sky, Even haze, Low haze (a layer that lies on the low ground, `hazeMean()` of `sky-tsl.ts`), and Drifting haze (the shared fog's banks, from 700 m on). Fog in the weather takes the place of the drifting haze.

**Distance.** Things past 140 m soften a little (Distance blur). Far lamps and windows twinkle: more with distance, some behind leaves (Far lights).

**Lamps.** Every other pole carries a street lamp, from the second pole on; the pole by the eye has none. Blender marks each lamp as a place, and `hangLamps()` hangs a spot light there: two street lamps, two garage lamps, and two on the cross streets. Only the nearest street lamp casts shadows. A paint with `lamp` comes on at dusk with them. The lamps of the cross streets reach only the streets and the cars, through `lightsNode`: four more lamps for the whole scene took a frame from 24 ms to 57 ms or more.

**Weather.** `weather.js` holds four skies (Clear, Clouds, Fog, Rain). `?sky=` takes a name. Clear holds no cloud and keeps the approved look. Rain fills the low middle of the lane and darkens the asphalt. The fog starts 1.5 km away, on the inlet. The Mirror stays in the graph in dry weather with rays of no length, because a switch builds every material again and stops the picture for seconds.

**Paints.** The asphalt is old and dry: Surfaces' Fade at 90 % and Standing water at 0, from `FX_PRESETS.eastvan`. A leaf paint's `up` turns its normals to the sky, so the lawn takes one even light. Plants take no soft shade.
<!-- /gen:files -->

## Render pipeline

The View, in order: the cloud march, the fog march (half size), the scene with soft shade and mirror, smoothing over frames, fog, rain, then bloom, the grade and Film. A lane capture for the sedan draws one part after the scene, for seven frames. The sun's shadows draw again only when the camera or the sun moves, so moving cars take a soft dark patch, not a cast shadow.

## Sound

To write.

## Quality and performance

| | |
|---|---|
| Pixel ratio | The View uses up to 2 on Standard or 3 on High. A still returns to full resolution. |
| Inlet fog | Auto uses 12 fine and 6 coarse steps while the View runs. At rest and with reduced motion it uses 16 and 8. Manual holds each count independently. |
| Slow-frame step | The View measures drawn frames against 30 fps or Film's lower cap. After 4 s it checks every 2 s, reduces resolution under sustained load and tries a step up after 8 steady seconds. Minimum ratio 1, or native when zoomed out below 1. |
| Idle | Each loop stops 60 s after the last input, and in a hidden tab. The walk's loop sleeps while the View shows, and the View's while the walk shows. At rest the View asks for no frame at all: it stops three.js's own empty frame callback too |
| Reduced motion | Walk: no sway, the crow hops off and back with no loop, the lid snaps, the camera jumps to a stop. View: cars, clouds, fog and rain stand still, the hour and the weather change at once, and only a touch draws. The picture opens with a car on the first street |
| Start-up | The View loads on the first visit: 2.33 MB of scene (517,732 triangles), 306 kB of leaf data and 2.5 MB of sedan |
| Measured | 2026-12-27, in-app pane with Film. WebGPU drive at 1808 × 1720: median 32.8 ms, p95 35.1 ms. WebGL2 parked at 1356 × 1290: median 35.8 ms, p95 51.3 ms. Resolution adapts to load. No phone measurement. |
| Limits | 640,000 triangles in the packed scene, 2.5 MB, 256 paints; the tests hold them |

## State and storage

| Key | Holds |
|---|---|
| `stimming.eastvan.<module>.<key>` | A Dev row, such as `surfaces.glint`, `cam.lens` or `scene.bins`. Reset in the Dev sheet clears them; Copy FX gives them as JSON |

The hour and the weather start at Golden and Clear on every visit.

## Attributions

The annex below the stage links to OpenStreetMap (ODbL), Copernicus WorldDEM-30 and the City of Vancouver (Open Government Licence) in `eastvan/annex.json`. The Attributions list reads the rows marked East Van on the public Credits page. That page and `eastvan/CREDITS.md` hold the full notices, including the Copernicus liability statement.

## Tests and QA

`node --test eastvan/tests/*.test.mjs`. For the View: `alley.test.mjs` (the packed file, its limits and places), `alley-view.test.mjs` (credits, the bar, the Dev rows, the rest), `alley-traffic.test.mjs` (ten minutes of traffic with no crash), `sedan-drive.test.mjs` (tyre contacts, suspension, parking and replay), `view-resolution.test.mjs` (slow frames and recovery), `hour.test.mjs`, `weather.test.mjs`.

## Known issues

- The edges of the lane take no film of water in rain: the shared Wet ground has no WebGPU half. Roofs, walls and grass do not look wet.
- Houses past 115 m and garages past the sixth lot keep plain shapes.
- On an upright phone the lane stands outside the frame.
- The cross streets are archetypes, with no shops and no painted lines.

## Legacy build

None.

## History

| | |
|---|---|
| The View | `stimming-fyt4`, plan `docs/plans/eastvan-view.md` |
| The walk | `docs/plans/eastvan.md` |
