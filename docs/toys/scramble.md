<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Scramble crossing (`scramble/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet |
| Motto | None yet |
| Shelf | Lab, tag "Stimmings Lab", Slate |
| Stage | None |
| Series | None |
| Accent | `oklch(0.86 0.02 90)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

Idea 380, a real city junction from above. All walk lights go green at once, and crowds from four corners stream through each other. Tom wants it as an ambient piece: the city, the lights and the shadows count as much as the people. Bean `stimming-kdwr`. Plan: [scramble.md](../plans/scramble.md).

## Rules

- The toy reads only baked site files. It never calls OpenStreetMap.
- A change to a site file comes from `scramble/bake/bake.mjs`, never by hand.
- Default views change only from Tom's Copy view JSON (Tom, 2026-12-06: "have a json copy for it to lock it in").
- The crowd keeps moving with no input. The toy has no Asleep state (Tom, 2026-12-06: "Yes, keep moving"). This is an exception to the frame loop table in `docs/standards/code.md`.

## Direction

- Ambient: a thing to leave on the screen for a while (Tom, 2026-12-06).
- Top-down view and an iso view. Top: perspective, straight down, north up. Iso: parallel view from the south-east corner, eye at 45 degrees.
- Eight real junctions: four Asian, four Belgian.
- Look: a real night city (Tom, 2026-12-06: "B: Real night city"). Real materials, practical lamps and haze; no wall-to-wall neon.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | View (segments): Top, Iso; keys 1 and 2 |
| Actions | None |
| Slider | None |
| How to play | 1 2: top or iso view. Scroll, pinch, + -: zoom. Drag: look around. 0: back to the whole view. Tap a corner: a bigger crowd at the next green |
| Settings | Junction (Ginza, Shibuya, Causeway Bay, Ximending, Keyserlei, Flagey, Zuid, Saint-Lambert; Ginza by default; `?site=<id>` opens one for QA), Hour (stepper: Now, Dawn, Day, Afternoon, Golden, Dusk, Blue, Night; Dusk by default), Quality, then Reset (also zooms home) |
| Dev (`?dev`) | Time: Hour. Top camera: height, lens, bearing, east, south. Iso camera: span, height, bearing, east, south. Lock in: Copy view JSON |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Near a corner (30 m): that corner's kerb ends get 1.5 times their usual crowd, at once in a wait, else at the next wait. Taps add up |
| Drag | Pans the ground under the pointer. Pan reach grows with zoom, up to 260 m out at full zoom |
| Keys | 1 top view, 2 iso view; + and - zoom about the centre; 0 eases back to the set view |
| Wheel, pinch | Zoom about the pointer, 1 to 6 times closer, eased; zoom and pan sit on top of the set view of either camera. Tilt: nothing |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three |
| Importmap | Word for word |
<!-- /gen:stack -->

Real sun shadows and two camera views need a 3D scene (`docs/stack.md`, decision guide 2).

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `stage`, `pageReady`, `whenVisible`, `onQuality`, `pixelRatio`, `reduced`, `onReducedChange` |
| `shared/intro.js` | `intro` |
| `shared/daytime.js` | `dayClock`, `HOURS` |
<!-- /gen:shared -->

None.

## Files

<!-- gen:files -->
| File | Role |
|---|---|
| `index.html` | The page |
| `bake/bake.mjs` | OSM to site file, and the site list; pedestrian streets bake as walks, not roads; a marked zebra node with no crossing way bakes to a line across its road |
| `sites/<id>.json` | One baked junction |
| `src/main.ts` | Boot |
| `src/setup.ts` | Renderer, intro, storage |
| `src/world.ts` | Scene, sun or moon key, sky fill, the hour clock (`dayClock`, eased; Now follows the device), shown site |
| `src/view.ts` | Top and Iso cameras, canvas size |
| `src/loop.ts` | Frame loop: 30 fps while the page shows |
| `src/city/site.ts` | Site type and loader; `keepSide`: traffic keeps left in Tokyo and Hong Kong, right in Taipei and Belgium; `HAND`: a hand-placed centre and zebras where OSM maps too few or misplaces one (Antwerp, Flagey, Zuid, Saint-Lambert), and road strips where OSM leaves a junction box unmapped (Saint-Lambert) |
| `src/city/build.ts` | City meshes |
| `src/city/surface.ts` | Road surface lookups, roads across a way, twin one-way roads; crossings stretched to the kerbs |
| `src/city/marks.ts` | Road markings: centre lines, lane lines, stop lines across the half where traffic comes in on its kept side |
| `src/city/pavement.ts` | Pavement runs and street lamp spots beside roads 6 m and wider; building lookups |
| `src/city/lamps.ts` | Street lamps: pole, arm, head, and a pool of light on the ground |
| `src/city/wet.ts` | The wet uniforms and the puddle map both wet shaders share |
| `src/city/glints.ts` | Lights mirrored in the wet road as streaks |
| `src/city/haze.ts` | Haze: a height fog in place of three's fog chunks, deepest on the street floor, clear above 30 m |
| `src/city/contact.ts` | Contact shadows: a baked map of blurred building footprints for the wall feet, and soft blobs under cars and walkers |
| `src/city/roofplace.ts` | Roof clutter spots: stair huts, water tanks and air-con units, clear of the roof edges and of each other |
| `src/city/roofs.ts` | Roof clutter as two instanced meshes: boxes for huts and units, cylinders for tanks |
| `src/city/heights.ts` | The seeded random and the building height both the city and the signs use |
| `src/city/signplace.ts` | Sign spots: up to six screens on tall street walls that face the Iso eye, and up to 90 blade signs on street walls |
| `src/city/signs.ts` | Sign faces from one canvas atlas with made-up words, their glints and coloured light pools on the street |
| `src/crowd/junction.ts` | The junction centre (the road vertex where most wide roads meet), its crossings on the arms, split pieces merged. Arm zebras: a zebra more than about 24° off square to its arm (not a diagonal) drops out, and a wide arm with no zebra gets a square one just past the junction box (`withArmZebras`, applied as a site loads). A `HAND` site takes its own centre and zebras instead |
| `src/crowd/crowd.ts` | Walkers: steering, keep-left lanes, a hurry while the walk light flashes, tap boosts, instanced bodies |
| `src/crowd/cycle.ts` | Signal cycle: walk 40 s (last 6 s flash), all red 3 s, then each road axis green 10 s and amber 3 s with all red 3 s after; 75 s in all |
| `src/traffic/lanes.ts` | Car lanes: in along a road on the drivers' kept side, straight across, out along the far road; each ends where the road surface ends, up to 180 m. Where the centre lies off the road and no lane fits, the zebras' own normals give the headings. A bent junction pairs each arm with its most opposed arm, at about 100° or more, that fits a lane |
| `src/traffic/models.ts` | Car kinds: saloon, tall taxi, kei car, van, box truck; size, lamp height, share and paints |
| `src/traffic/cars.ts` | Cars: one arrival about every 15 s per lane, at most 10 a lane; the intelligent driver model; stop on amber when they can; wait at the line while any walker is on the road |
| `src/city/signals.ts` | Walk lights at each side crossing end; car lights on arms from the kerb on the drivers' kept side |
| `src/crowd/street.ts` | Street walkers: one pavement run end to end, then a new start |
| `src/ui/bar.ts` | Bar spec |
| `src/ui/tap.ts` | A tap on the ground to a corner boost |
| `src/ui/zoom.ts` | Wheel, pinch and key zoom, drag pan |
| `src/qa.ts` | QA hooks under `?qa` |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | Sun shadow map, 4096 | Depth | Buildings cast onto everything |
| Scene | Screen | `MeshStandardMaterial`, vertex colours | Ground, roads, zebras, buildings; ACES tone map |
| Ground | Same pass | The floor material, patched in `onBeforeCompile` | One floor mesh with a kind per vertex (`aKind`): asphalt gets grain, stains and soft repairs; paving gets 0.6 m slabs with joints; kerbs (0.18 m light edges) and rails stay plain. Fine detail fades below about two pixels |
| Markings | Same pass | The paint mesh | Roads 6 m and wider: a white dashed centre line, solid yellow from 12 m; white lane dashes (5 m on, 5 m off) every lane of about 3.2 m; a 0.45 m stop line across the incoming half before each zebra. Two one-way roads side by side count as one road. Lines stop at zebras, at side roads and inside junction boxes |
| Wet | Same pass | The floor material | A thin film of water on all ground, puddles in noise-made low spots. Wet ground is up to 40 % darker and glossy (roughness 0.12), so the key light glints. It mirrors a paled sky by Fresnel: zenith from above, horizon at a glance |
| Glints | Same pass, additive | `ShaderMaterial` on instanced quads | Lamp heads, headlights and tail lights mirrored in the road. Each sits where the eye ray to the light's mirror image meets the ground, stretched towards the eye; puddles show it most. A car light facing away shows none. Off by day |
| Windows | Same pass | The building material, patched in `onBeforeCompile` | Floors 3.4 m, bays 2.6 m from a per-vertex wall distance (`aWin`). About 45 % of buildings are offices with a glass band each floor and posts every 1.3 m; about one floor in six stays lit, cool white, in runs. Other buildings have punched windows; about one in eight is lit, warm. Light comes in runs of four to seven bays, never as an even grid. Ground floors are shop fronts, about 60 % lit. By day the panes read as darker glass |
| Facades | Same pass | The building material, after the windows; `aWin.z` carries the wall height, 0 on the roof | Glass is blue-grey, half mixed in, each pane a little different. Offices have cool metal spandrels between the glass bands. Other buildings have a shadow line at each floor slab and faint piers between bays. Each shop of three bays has a fascia in one of six muted colours, lit softly from below when the shop is open. A pale parapet cap runs along the top 0.5 m |
| Roof clutter | Same pass | Two `InstancedMesh`es in the city group; they cast and take shadows | Roofs over 120 m² get a stair hut 3 to 5 m across; over 200 m², a water tank six times in ten; one air-con unit per 70 m², at most 14 a roof. All stand 1.2 m or more from the edge, turned to the longest wall. Huts are dark weathered grey, tanks pale steel, units white, so they read against the roof. About 250 huts, 110 tanks and 1,800 units at Ginza |
| Walkers | Same pass | `InstancedMesh` of capsules, instance colours | Up to 1600 walkers; they cast shadows |
| Street lamps | Same pass | Instanced poles, arms and heads; pools as instanced quads, additive, a soft round texture stretched along the road | About 760 at Ginza, one every 22 m each side. They fade in with `lamps` from 0.25 to 0.6; pools overlap into one glow along the kerbs |
| Signals | Same pass | Poles and heads in `MeshStandardMaterial`; lamps in unlit `MeshBasicMaterial`, not tone mapped | Walk lamps sit side by side, so the top view sees both |
| Cars | Same pass | One `InstancedMesh` per kind, tapered blocks and wheels; vertex shade 1 takes the instance paint, glass, tyres and trim stay dark. Lamp bars and the taxi roof sign as unlit instanced meshes | About 90 at Ginza: saloons 34 %, tall taxis 26 % (deep indigo, some black, a rare yellow), kei cars 15 %, vans 15 %, box trucks 10 %. A car shows in its own kind's mesh only. Headlights and taxi signs grow with the dark; tail lights brighten when a car stands |
| Signs | Same pass | Unlit quads from one canvas atlas (Helvetica Neue or Arial, 700); additive ground pools; glints | Screens: up to six, within 130 m, on walls 14 m and taller that face the Iso eye; eight designs (TSUKI, AME, YORU, KAZE, HIKARI, MACHI, MORI, HANA). Blades: one spot per 9 m of street wall, about a third used, 1.6 m out from the wall and 5 to 9 m tall, the 90 nearest the centre; twelve designs (SOBA, BAR, CAFE, SAKE and more). Screens stay lit by day; blades and pools grow with the dark. Colour gain stays at 1.2 or below so the colours do not clip to white |
| Haze | Same pass | three's four fog chunks, swapped at import; `scene.fog` carries the layer top (`near`) and the run (`far`) | The haze thickens below 30 m. A colour dims to 1/e over 140 m of ray by day and 80 m at night; the Iso eye's slant shortens the run. By day it is the horizon greyed by half; at night a warm lamp murk. Additive pools and glints take no haze |
| Contact shadows | Same pass | A 2048 px canvas map over 880 m, read by the ground shader; one blob `InstancedMesh` per body mesh, sharing its `instanceMatrix` | Building footprints, blurred about 3 m, darken the ground at the wall feet by up to 30 % and more in inside corners. Cars get a blob 0.5 m wider and 0.6 m longer than the car, at 0.6 opacity; walkers a 0.8 m oval at 0.45 |
| Street walkers | Same pass | A second `InstancedMesh` of the same capsules | Up to 2400 (Ginza: about 1300); they cast shadows |

### Uniforms

| Uniform | Holds |
|---|---|
| `uLamps` | Window light, 0 by day and 1 at night: `dayAt(hour).lamps` |
| `uWet` | Wetness, 0 dry to 1 wet; now always 1 |
| `uSkyZen`, `uSkyHor` | The sky the wet road mirrors: `dayAt(hour).sky` zenith, and the two horizon colours mixed |

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio()` |
| Slow-frame step | None |
| Idle | Drifts at 30 fps with no input and never sleeps (Tom's rule above); a hidden tab or an off-screen stage stops the loop at once |
| Reduced motion | The crowd eases to a stop over 2 s; the loop stops. Zoom and pan still answer, at once. A tap on a corner stirs the crowd at half pace through the next walk, then it eases to a stop again (Tom, 2026-12-06: "Yes, softly") |
| Phone | The lens spans the narrow side, so the junction stays in the middle; the bar and its sheets fit 375 px |
| Errors | A failed sim step still draws the frame and keeps the loop |
| Start-up | Shell default |
| Measured | 2026-12-06, in-app pane on the dev Mac, Ginza at dusk, 2016 x 1504 px: first frame at 0.6 s warm; one render 6.1 ms median, 12.2 ms p90; the loop holds its 30 fps. Own files 0.76 MB (code 124 KB, eight sites 632 KB). A phone is not measured |

## State and storage

| Key | Holds |
|---|---|
| `stimming.scramble.view` | Top or iso |
| `stimming.scramble.hour` | The Hour setting |
| `stimming.scramble.site` | The Junction setting |
| `stimming.scramble.*` | Shell settings and Dev rows |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| OpenStreetMap contributors, via Overpass | Map data: `sites/*.json` | ODbL 1.0 | Credits page (`CREDITS.md`) |
| three.js 0.170.0 | Library | MIT | Credits page |

## Tests and QA

`tests/scramble-junction.test.mjs`: the Ginza crossings and the kerb stretch; Shibuya gets five sides and one diagonal, each piece of zebra once; arm zebras leave Ginza and Shibuya alone and give Causeway Bay square zebras west and east. `tests/scramble-signals.test.mjs`: no car green with a walk green, each axis gets a green, the Ginza plan (four sides in two groups, two diagonals), car lanes stay on the road, Ximending's lanes keep right where Ginza's keep left. `tests/scramble-junction.test.mjs` also checks Antwerp's four hand-placed zebras reach their kerbs, and Flagey's four and Zuid's five give lanes on both axes; Saint-Lambert bakes its zebra nodes, patches its junction box and gets lanes. `__qa.crowd().carsIn` counts cars inside the junction; QA over 4 cycles found none during a walk. `tests/scramble-pavement.test.mjs`: pavement runs stay off roads, out of buildings and 40 m clear of the centre; lamps stand off the road and face it. `tests/scramble-marks.test.mjs`: Ginza markings lie on the road, lane lines stay off the zebras, stop lines are many. `tests/scramble-signs.test.mjs`: Ginza gets three to six screens and over 30 blades, each sign faces out of its building with a wall behind, screens face the Iso eye. `tests/scramble-roofs.test.mjs`: Ginza roofs get huts, tanks and units, each inside one roof and clear of its edge, none overlapping. `?qa` adds `__qa.run(s)`, `__qa.crowd()` (with `stir`: 1 waits for a walk, 2 walks it) and `__qa.boost(x, z)` to step the sim in a hidden pane.

## Known issues

- Buildings mapped as OSM relations are missing (`stimming-kdwr`).
- No menu icon yet: `shared/menu/icons/scramble.js` returns 404 and the annex shows a blank emblem until the Slate tile lands (`stimming-kdwr`).
- No favicon yet: `shared/favicons/scramble.png` returns 404 until Tom runs `tools/favicons.mjs` after the icon (`stimming-kdwr`).
- Causeway Bay and Saint-Lambert get cars on one axis only; Keyserlei's Leien carry cars northbound only (`stimming-kdwr`).
- Saint-Lambert has 3 zebras; OSM maps the junction box only in part (`stimming-kdwr`).
- Walkers keep left at every junction, also where traffic keeps right (`stimming-kdwr`).
- A `?site=` QA link opens the right junction, but the Junction row shows the stored one (`stimming-kdwr`).

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/scramble.md` |
| Version | None |
