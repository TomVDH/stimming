# Dépanneur (`depanneur/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None (Tom sets it) |
| Motto | None (Tom sets it) |
| Shelf | Main, number 113 |
| Stage | None |
| Series | Vistas |
| Accent | `linear-gradient(100deg, oklch(0.6 0.19 28), oklch(0.86 0.13 90))` (proposal) |
| Sound | Yes |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A Montréal corner store at night, in falling snow, on a street corner, seen from one floor up across the crossing. The hand shovels the snow and the snow comes back. The night goes on by itself: people come for beer, beer sales stop at 11 pm, the crew clears the street.

## Rules

- The design and the build plan: `docs/plans/depanneur.md`. Tom judges each step before the next.
- `src/measures.ts` holds every size.
- Snow and weather came first. The street, the cars and the lamps followed; the shop and its building came after (Tom, 2026-12-19: "not yet the store and corner building"; then "for the building, the dep interior etc (we will make use of sonder shaders for apartments above").
- The shop name is fictional. Tom supplied two poster sheets and asked for their logos in the windows (2026-12-21).

## Direction

- The shop is the only bright thing on the block.
- The street feels lived in: it never reads as one lit box in an empty place.

## Controls

- Tap snow for a short scoop. Drag to shovel. Each pass takes up to 0.1 m. The blade holds 0.045 m³; the rest falls off both ends as lumps. Release to throw, or flick to throw farther. The blade lifts out of view after the throw. Arrow keys shovel at walking pace.
- Four fading nudges, after the opening: "Shovel the snow", "Move up to the windows", "Shop closes at 11 pm", "The lost cat is upstairs". Their `when` in `toys.json` is `event`, so the shell does not show them over the opening; `main.ts` starts them.
- Slow TV (Tom, 2026-12-22: "this one also will have slow tv"): after 60 s with no input, a fade to black, then nine quiet frames in a loop, 14 to 20 s each (`src/reel.ts`). The neon frame waits for an open shop. The clock, the storm and the sound run on. After 10 minutes the street slows to a stop, the sound fades and the page sleeps. A click, a key or the wheel brings back the visitor's view; that click does not shovel. The opening, the article and an open sheet hold it back. Reduced motion has no Slow TV. Its values are in Dev > Slow TV.
- Drag on the building, right-drag anywhere or drag with two fingers: pan round the corner and up or down. The camera eases to a stop. A pan lifts the eye to 10 m at most, just over the roof, so the skyline shows (Tom, 2026-12-22: "do not allow to bring the camera too high", then "allow the camera to go up a little more so we can QA the montreal skyline"); Roof stays at its own height. The wheel or a pinch moves the eye to within 3.6 m of the door at the same focal length. Near the glass, the camera tracks along each wall.
- The eye leans after the cursor and sways a little, as in Sonder. It holds still while the hand shovels. Reduced motion cuts the sway, lean and easing.
- I pressed twice, or "Read the article" in the ? sheet, opens the article, as in Sonder: a cut that puts the shop on the left, the text on the right. I, Esc or its close button shuts it; so does a change of view. The arrow and Page keys scroll it.
- The camera button (View), or V: cuts to the next of eight views (Tom, 2026-12-19: "diff angles and altitudes are permitted -- prefer off centre positioning so street is visible"). Settings > View holds the same list. Home resets the camera to Crossing. The shovel works in every view but Inside.
- Inside, the eighth view (Tom, 2026-12-28: "an in-thestore-camera angle looking outside"): at eye level by the door: the till, the clerk, the backs of the posters, and the red car in the snow. The first angle, low by the counter, did not work (Tom, 2026-12-28: "that angle doesnt rly work lol"). The eye keeps its place: no pan, no zoom, a small lean. Only there, `shop.inside()` shows the backs of the glass, the prints and the snack bags, and `flakes.behind()` lets the shop's shapes hide the flakes. From 23:06 the room is dark and the lamp lights the street.
- After the shared intro, an opening plays on every load (Tom, 2026-12-22: "tight cuts -- villeneuvian"): the sky over the roofs, the street lamp with the storm in its light, a buried car with the shop's sign behind the stair, the neon, which flickers, beside a lost-cat poster, the shop's door from inside, low and tilted, as a gust blows it open and snow comes in (Tom, 2026-12-28: "a dutch/anime inspired cut of the door corner opening and some snow flying in"), that cat in the window upstairs, a slow fade to black, then the corner and its entrance from high up, as in Roof (Tom, 2026-12-23: "corner sideways towards the entrance up"). The name stands on the clean snow at the lower right; when it is gone, the camera sinks and turns slowly to the corner (Tom, 2026-12-23: "show the title on the snow to the right -- after that's done -- slowly pivot to the default corner view"). The name has Sonder's type, flash and fade: Iosevka Term Slab 700 (Tom, 2026-12-22: "follow same style of intro text as sonder"). The frames are still or very slow, as in anime (Tom: "static -- slow moving -- ambient and establishing"): the roof slides past the city, and the street cut creeps to the shop. Past the roof stand downtown and Mont Royal, as a paper cutout: the shop is in Mile End (Tom, 2026-12-22). The storm comes in with the street lamp and starts to end before the name. The opening lasts about 52 seconds and ends on Crossing, whatever view the last visit left. A click, a key or the wheel skips it. Reduced motion shows only the name.
- The bar has the shared settings, and Settings > Performance > Look: Lively or Film. It opens in Film (Tom, 2026-12-22).
- Time of day runs from 21:00 to 00:30 in eight minutes. Reduced motion leaves the clock in your hands. From 23:00 the shop closes light by light, in about 15 seconds (Tom, 2026-12-28: "maybe a sign on the door changes -- and the lights gradually go off"): the fridge, the card on the door turns from OUVERT to FERMÉ, the neon, the light box, then the tubes from the back row to the front. Each lamp dips, comes back and fades. The last tube is dark at 23:06:30. `ENDS` in `shift.ts` holds the order. Moving the slider leaves the snow in place.
- Customers come from either sidewalk or across either street. Some go straight to the till. Others browse the front shelves, middle aisle or cooler. They head home or continue along another street. Visits run back to back from 22:30 to 23:00. The clerk stays until the last row goes dark. Passers-by still round the corner and cross the street after closing. Scrubbing the clock replays the same visits without stamping new footprints.
- Settings holds View and Storm, and the clock on a narrow stage. It has no Fog (Tom, 2026-12-28: "take off the fog control as it does little decent here"); the shared weather's fog stays at 0. Storm is how strong a storm gets. By itself a storm rolls in slowly (18 to 34 s), holds for 15 to 75 s, then dies down (20 to 40 s); the lull after it takes 40 to 120 s (Tom, 2026-12-22). Dev > Snow > Between storms is the share that stays in the lull; 1 keeps the storm on. With reduced motion the weather stays at Storm.
- Dev > Posters: apply Quartier or Tabagerie to all seven slots. Use the arrows on a slot to choose a print or Clear. The three front slots run from the stairs to the neon, the three side slots from the door down Maridat. The last slot is beside the door.
- Dev (`?dev`): Light, Camera, Skyline, Snow and Snow crystals, the toy's own rows; then one group per shared module: Screen GI, Screen reflections, Smoke, Rooms behind glass, Weather, Rushing fog, Sky, World precipitation, Film. Copy FX gives their values for `shared/fx-presets.js`. Reset puts every Dev value back to its default and reloads.
- Dev > Light: Street light, Shop light, Sky light, Snow glow, Window shadows and Shadow softness. Shop fog density (0.62) sets how thick the moving fog is near the windows. Shop fog glow (0.39) sets how much the shop lights that fog. Both run from 0 to 2. At density 1 the fog matches the street.
- Snow crystals has Brightness, Radius, Density, Spread and Wind lift. Set Wind lift to zero for still glints. Set Brightness to zero to hide them.
- On WebGPU, Dev > Screen GI: Global illumination > GI on controls bounced light. Screen GI: Ambient occlusion > AO on controls contact shade. The pass still runs with both off.

## Renderer and libraries

three.js 0.186.1, WebGPU; WebGL2 on Firefox-based browsers (`shared/backend.ts`). Safari takes WebGL2 too: it refuses a shader with more than 8192 bytes of private variables, and the lit shaders here take up to 15,000 (an iPhone 15 on Safari 26.6.1 left out the walls and the ground snow, 2026-12-26). `takesLitShaders()` in `src/view.ts` tests the browser for that limit, not for its name. On that iPhone the store shows and runs well, with the Blender parts (Tom, 2026-12-28). The importmap is ramen's, word for word. `shared/screenlight-tsl.ts` runs SSGI on WebGPU and adds Mirror on adapters with at least 40 colour attachment bytes per sample. Both are off on WebGL2. Presets: `FX_PRESETS.depanneur.gi` and `.ssr`.

## Shared modules

`stim.js`, `slowtv.js`, `nudge.js`, `intro.js`, `detail.js`, `catalog/article.js` (the article card, as in Sonder), `backend.ts`, `screenlight-tsl.ts`, `megacity/near/rooms.js`, `rooms-tsl.js` and `megacity/vancouver.js` (Sonder's rooms, behind the flat's windows), `volnoise-tsl.ts` (Perlin-Worley noise on the snow), `precipfield.js` and `precipfield-tsl.ts` (the flakes), `weather.js` (the storm and the fog), `fogvolume.js` and `fogvolume-tsl.ts` (the rushing fog), `sky.js` and `sky-tsl.ts` (the sky, the cloud, the haze), `film.ts` and `film-tsl.ts` (the Film look), `film-dev.js`, `fx-presets.js`, `devrows.js`.

The toy's values sit in `FX_PRESETS.depanneur`. Its links sit in `DEV_WIRES.sky`, `.precip` and `.rushfog`, each under `depanneur` (`shared/devrows.js`). The toy runs the links from that table, so the table and the toy always agree.

| Input | Drives |
|---|---|
| Storm | Wind and gusts, the number of flakes, the settling snow, the cloud cover, the haze, the city light that the cloud sends back; every layer of the rushing fog, and its speed |
| Film's shutter and frame rate | The length of each flake's streak, while Film is on |

`weather.js` also gives values for rain on glass and for water. The scene has neither, so they drive nothing.

## Files

| File | Role |
|---|---|
| `src/main.ts` | Boot and wiring |
| `src/measures.ts` | Every size, the snow grid's place |
| `src/view.ts` | Renderer, camera fit, bounce light, Film, frame loop |
| `src/sky.ts` | The sky, the cloud, the haze and the city's light, set by the weather |
| `src/light.ts` | The light levels, the lamp and tube colours, the panes, and the shop's beams with the shadow of their bars and posters |
| `src/fog.ts` | The rushing fog's light (city, street lamps, shop beams), its path round the corner, and the shop, which it stays out of |
| `src/shots.ts` | The eight views: place, aim, lens, and how far each leans |
| `src/opening.ts` | The opening: its cuts, the black, the pan, the name and the skip |
| `src/reel.ts` | Slow TV: its frames, the fade in and the way out |
| `src/camera.ts` | The camera's sway, lean, damped pan, dolly and cut, pure |
| `src/input.ts` | The pointer, the wheel and the arrow keys |
| `src/scene/shop.ts`, `kit.ts` | The diagonal shop, its canopy and lights; materials and small parts |
| `src/scene/print.ts`, `threshold.ts` | Light boxes, neon, glass, folded paper with roughness and bump maps, door, signs, moulded bottle crates and newspaper box |
| `bake/panes.html`, `panes.webp` | The inner faces of the shop windows and door. Open the bake page on the dev server and save `panes.webp` in `depanneur/`. It uses the shared Wet pane (`glassrain.js`, `wetglass.js`) once for all seven panes. |
| `src/posters.ts`, `posters.webp` | The 19 crops from Tom's sheets, their ink colours and the two sets. The paper and its shadow fit the same rectangle. |
| `src/scene/decals.ts`, `decals.webp` | Seven small stickers from Tom's sheets and three painted payment marks. One cutout spans the door and the two narrow panes. |
| `src/scene/stock.ts`, `goods.ts`, `bake/cooler.py` | Both faces of the aisles, bottle racks, hanging chips and checkout. One atlas combines Tom's poster marks, wrappers and price tickets. Blender bakes the cooler to `cooler.webp` |
| `src/night/shift.ts`, `visits.ts`, `walks.ts` | Shop clock, closing sequence, routes and poses inside and on the street |
| `src/night/sound.ts`, `sound/*.mp3` | Wind, café and door chime. The car recording stays unloaded. |
| `src/night/traffic.ts`, `src/scene/traffic.ts` | The passing car and its lights, off in `main.ts` |
| `src/scene/people.ts`, `bake/people.html` | The clerk, five customer silhouettes and the passers-by. Open the bake page on the dev server and save `people.webp` in `depanneur/`. It takes 12 steps and four poses per figure from Frietkot's `shared/figures.ts`. Both renderers use the same sheet. |
| `src/scene/street.ts` | The block: where everything stands |
| `src/scene/brick.ts`, `bake/brick.mjs` | Four brick colours share a normal map and a packed occlusion and roughness map. `node depanneur/bake/brick.mjs` bakes the four `brick-*.webp` files with ImageMagick. |
| `src/scene/skyline.ts` | Montréal as a paper cutout: downtown, Mont Royal with its cross, Mile End's roofs. `src/sky.ts` puts it at the horizon. |
| `src/scene/skyline-data.ts` | Generated by `node depanneur/bake/skyline.mjs`: real tower heights from OpenStreetMap and the ridge from Terrain Tiles, as seen from rue Villeneuve at rue Clark. The sheet draws the city closer together (0.62) and taller (1.75), or a wide lens loses it. The near roofs are drawn, not real. |
| `src/scene/skyline.ts`, `drawStreets()` | Street light that rises from behind the near roofs, in front of downtown; `src/sky.ts` drifts slow banks through it (Tom, 2026-12-22: "slow hanging street glow in the burbs", then "the band should glow up from behind geometry, not eclipse it"). Dev group Skyline: Street glow, Glow drift. |
| `src/scene/building.ts` | The corner building round the shop: brick, windows, cornice, the flat's door and landing, meters and vent |
| `src/scene/stairs.ts` | The curved iron stair, the neighbours' straight flights and the iron balconies. A landing opens on the side of its flight. |
| `src/scene/baked.ts`, `bake/stair/`, `stair.bin.gz`, `shop.bin.gz`, `street.bin.gz`, `cars.bin.gz`, `stairwall.webp` | The normal look (Tom, 2026-12-28: "Make it normal"; stimming-93ug, stimming-jf03, stimming-fmjk, stimming-hg13): the curved stair, the rain pipe, the shop front and the street objects (lamps, trees, hydrant, parking signs, crates, bin bags) and the parked cars from Blender, with their light baked in five groups that follow the toy's levels. Shared Baked light (`shared/bakedlight-tsl.ts`, stimming-c7n3) reads and lights them; its Dev group is Baked light. `baked.ts` holds the paint, the snow and the gloss, `bake/stair/` the models and the lamps, `tools/bakedlight/kit.py` the bake. The glass, the prints, the neon, the stock, the lamp bowls, the car plates and the roadwork boards stay live. Each file loads a second time if the first try fails; without one of them, the street keeps the old parts, whose code stays for now. In the console, `__dep.front.set(false)` shows the old parts. Baked parts show no live shadow. To bake again: `node depanneur/bake/stair/context.mjs <folder>`, then `Blender --factory-startup -b -P depanneur/bake/stair/build.py -- <folder> <folder> bake 512`, then `cwebp -q 92 wall.png -o depanneur/stairwall.webp`. `bake 512 street` writes `street.bin.gz` alone, and `bake 512 cars` the cars. `look 32 day` in place of `bake 512` renders the shape. `assembly 96` saves the whole corner as `Depanneur.blend`: named collections, the door with its gust as keys, every view and cut as a camera (Tom, 2026-12-28: "Park this as a new assembly in blender"). Tom's copy is `# Depanneur` in his folder of Blender assemblies |
| `src/scene/chimney.ts` | The flue's plume on `shared/smoke2d.ts`, `fluid2d.ts` and `smoke.js`. A 144 × 96 grid on WebGL2 with float targets feeds both backends. The snow's wind drives it at up to 20 steps a second. Two more plumes on the same sheet run at half pace; 12 neighbours' chimneys share them in one mesh, each bent its own way (Tom, 2026-12-22: "more chimneys in the middle and distance"). Reduced motion holds the first warm frame. |
| `src/scene/flues.ts` | Which chimneys smoke: every row house, and far ones that stand 9 m apart; a plume gets smaller and thinner with distance, pure |
| `src/scene/flat.ts` | The flat as numbers: its openings, its rooms, its curtains, pure |
| `src/scene/cat.ts` | The lost cat in the window over the door: Tom's model, `cat.glb` (Tom, 2026-12-23: "replace cat with this one"). It loads late, pressed flat to fit behind the sash. It turns gently to the camera, always (Tom, 2026-12-23); `gaze.ts` holds the turn, pure. Its picture gives a little light, so its eyes and chest show |
| `src/scene/sills.ts` | The flat's reading lamp, books, radio, hanging basket and kitchen herbs |
| `src/scene/rooms.ts` | Sonder's rooms behind the flat's windows: their light, the TV, the Dev values |
| `src/scene/cars.ts`, `loft.ts` | Three parked car shapes with grilles, lamps, rear plates and snow on the glass rims and bumpers. Smooth skins from rows of points. |
| `src/scene/backs.ts` | The blocks behind the shop: 17 real Mile End houses from their footprints, with yards, and snow on flat roofs. The side street ends at avenue du Parc, which stays open (Tom, 2026-12-22: "at the end of our block to the right up is essentially avenue parc"). Only a high camera sees them (Tom, 2026-12-22: "OSM some form mile end pls"). OpenStreetMap has few floor counts there: the others take two or three floors. All roofs stay under the shop's roof |
| `src/scene/blocks-data.ts` | Generated by `node depanneur/bake/blocks.mjs`: OpenStreetMap footprints on both sides of avenue du Parc at rue Villeneuve, turned to the toy's streets and cut round the toy's own rows |
| `src/scene/houses.ts` | The row houses: brick, stone, tin cornices, a chimney each, mailboxes and panelled doors. The panes share a sheet of curtains and blinds. |
| `src/scene/ice.ts` | Icicles and the lip of ice on each cornice |
| `src/scene/things.ts` | Lamps, trees, the hydrant, parking signs and two tied black bags at the side-street kerb |
| `src/snow/grid.ts` | The snow's height grid, pure: cut, spill, drop, slide, fall |
| `src/snow/toss.ts` | Lumps and crumbs in the air and at rest, pure: throw, fall off, hop, meld |
| `src/snow/load.ts` | The heap on the blade and the lumps, drawn |
| `src/snow/surface.ts` | The mesh that reads the grid |
| `src/snow/look.ts` | The snow's material: feathered cover, Worley clumps, satin sheen, wet ground |
| `src/snow/shovel.ts` | The shovel's load, its pace and its swing |
| `src/snow/blade.ts` | The shovel's shape: a ribbed yellow scoop with a steel edge, an ash shaft and a D grip (Tom, 2026-12-28: "clean up the look of the snow shovel") |
| `src/snow/flakes.ts` | Falling snow and the light on the crystals |
| `src/snow/gust.ts` | The snow that blows in through the door, on the shared precipitation field. `blown()` in `src/opening.ts` holds the door's angle and the snow's strength. `baked.ts` takes the door out of `shop.bin.gz` as a part of its own; `shop.swing` turns its glass, card and stickers |
| `src/snow/crystals.ts` | Crystal sites on the walk, parked cars, window sills and roof edges. Gusts lift a few at a time. |
| `src/snow/spells.ts` | When a storm rolls in, how long it holds and when it ends, pure |
| `src/snow/weather.ts` | Runs the weather's links; puts snow back on cleared ground |
| `src/ui/bar.ts` | The bar |
| `src/ui/note.ts` | The article card and its keys, on `shared/catalog/article.js` |
| `src/article.ts` | The article's text |

## Render pipeline

The walls, window recesses and chimney take their brick courses from the merged street geometry in metres. A tile covers eight bricks by 22 courses. Clay and buff have separate colour maps. If either fails to load, its walls keep their plain colour.

Icicles grow in separate runs along the outer lip of the cornices. The crystals use the shared precipitation field. Each window sill and each two-metre patch of roof, car or walk catches the wind at different intervals. In a lull the patch stays still and skips its turn. A gust lifts a few grains at a time. They curl below the cornice, glint briefly off the sills or skim low across the walk. Patches on the walk read the four snow cells under each site. Digging or piling snow hides their glints until the snow recovers. Wind takes no snow from the shovel grid. Reduced motion keeps the crystals still.

The street pass tests the crystals against its depth. `view.ts` blends the pass's normal and colour layers, so a glint leaves the snow's own values for the bounce light. Facets catch cool sky light, warm lamps and shop light. Resting glints keep a minimum radius in wide views. Windblown powder has a subpixel radius except when a sill crystal catches the light. Its highlights soften under the lamps. The falling flakes keep their own pass.

One scene pass, then the bounce light and its smoothing (`screenlight-tsl.ts`). The rushing fog goes over that frame, then the flakes, a second scene: the smoothing would smear both. AgX tone map. With Look Film, shared Film takes that finished frame: 30 frames a second, the blend and the finish; the near lamp on the side street lights the lens dirt. Film and the flakes follow the camera's focus distance. The flake boxes follow the eye, but the flakes stay in world space. Four shadow maps: the shop's three beams and the street lamp.

The shop lights the street through three panes: the front, the side and the door. Each pane throws one beam from a point behind the glass. A mask of the pane (bars black, posters in their colours) shades the beam, and the shade blurs with distance. The snow, the fog and the flakes read the same beam. The fog takes a broader sample and fades each beam in over the first 95 cm. People, the near car, the shovel and the snowbanks throw shadows in the beams (layer `CASTS`).

The rushing fog (`shared/fogvolume-tsl.ts`) marches at half size, 36 steps to 30 m and 6 more to 90 m, against its own depth. It parts into drifts of about 6 m and lies low, under a top that swells and that a gust lifts. The lit snow throws the lamps' and the shop's light back up into it (Snow glow). It flows down the front street, round the shop and up the side street. It thins over the last 1.1 m before a wall: the light at the glass is too steep for the steps. The house stands in the street lamps' way, so its side of the fog is dark. Fog in front of a flake dims it. Three layers: puffs, sheets and ground drift. A gust crosses the street as one front: the same wind moves the fog and the flakes. With reduced motion the fog is there and stands still.

The snow is a grid of 700 x 700 cells of 5 cm on the CPU, sent to the GPU as one texture. It runs 35 m, from behind the shop out under every camera, so the shovel works on all the near snow (Tom, 2026-12-22: "allow us to scoop snow wherever"). The surface draws one square a cell for 20 m round the shop and one square to two cells past that. Still snow carries the two streets on past the grid, behind the shop's block; the shovel does not reach it. The surface reads it with a cubic B-spline, so a cut across the grid shows no steps. Settling snow rises evenly: the texture holds the last height and the next one.

The plough heaps snow along the kerb, with a gap at the hydrant. Two shovelled paths meet at the door. Boot prints lead up Maridat. Walkers press their left and right boots into the grid as they pass. The snow on the stairs, rails and fixtures stays in place.

On the bend, the rear tyres cut inside the front pair. Older ruts cross them on both streets. Both lanes have tracks, and the wheels press down about 60% of the snow (Tom, 2026-12-23: "a little less deep and also on both sides of the road"). Mud shows through the slush in them. The shovel can cut the ridges or bury the tracks. Fresh snow fills them and covers the grit.

Two orange roadwork signs lean against the service wall below the meters: RUE BARRÉE and DÉTOUR →. Snow sits on their edges. Their folded stands stop the shovel.

A mesh that the shader moves must set `positionPrevious` to the moved place (`placed` in `surface.ts`). Without it the smoothing sees false motion and the snow shakes. The flakes use a copy of the camera that the smoothing does not shift.

Spilled snow stands at most 0.16 m over the snow that fell there; more snow spreads wider. Ground that is clear stays clear. A lump gives its snow to the grid over 0.3 s, then sinks: no lump pops on or off. Churned snow evens out with the snow beside it, loses its rough look over 40 s, and its heaps sink back into the layer.

The flat's windows are Sonder's light rooms (`makeRooms().lite`): one flat pane a window, and the shader draws the room behind it. The corner room is one box behind three windows on two streets. `planRooms` (`megacity/vancouver.js`) turns the rooms of `src/scene/flat.ts` into the shader's plan. The modules load after the street starts, then the lamps come up over 1.4 s. `rooms.ts` loads them by path: the strict type check fails on their code.

The divided sashes stand 21 cm in front of the room planes. The objects on the inner sills are meshes in that gap. They move against the curtains as the eye moves. The reading lamp's shade follows the corner room's level and the glass's light setting.

## Sound

Sound starts muted. The first gesture with Sound on loads Tom's recordings. The winter wind plays lower and wider in stereo. It swells with the gusts, softly; each pass rises while the last one fades, so the wind never stops (Tom, 2026-12-22: "softer sound, less interrupted"). A low shelf lifts the bass below 240 Hz. A high-pass filter cuts rumble below 32 Hz. Stretches of jazz and café talk, 34 to 50 seconds long, drift in from down the street. The wind carries them: a gust brings the café nearer and clearer, a lull dulls it and takes it away, and it wanders a little across the street (Tom, 2026-12-22). Customers ring a door chime at the edge of hearing as they enter and leave: its gain is 0.003 (Tom, 2026-12-22: "super quiet"). Moving the time slider skips the chime.

The passing car is off. The street schedules no trips and creates no headlights, fog cones or red reflections.

## Quality and performance

The shovel picks the snow once per stroke. Its drag follows the plane through that point. A fast stroke checks the intervening cells for obstacles. Only visible lumps and crumbs go into the draw. A stationary blade reuses its heap and shadow maps.

Standard caps the frame at 1.4 million pixels and a pixel ratio of 1.5. Sustained slow frames take High to Standard, then cap the picture at 1 million and 740,000 pixels. WebGL2 can drop to 480,000 pixels if it still runs below 22 fps. Film measures drawn frames against its own cap. The toy remembers the step for the backend, quality and screen size. Twelve fast seconds try a higher step on the next visit. In Film the time of the graphics chip counts (WebGPU only), because Film's cap hides a fast frame: before 2026-12-28 one slow spell in Film lowered the picture for good. A quality change resets the step. WebGPU keeps at most two frames in flight. The fog depth camera skips the lights. The main camera updates shadows while people or the shovel move, then twice a second as snow settles. Reduced motion stops the loop when the picture settles.

At 1454 x 962 on WebGPU, removing duplicate shadow draws cut one Crossing frame from 509 draws and 3.01 million triangles to 393 draws and 2.25 million. At 984 x 684 on Side street, storm 0.7 and fog 0.36, 60 frames waited for the GPU took a median 25.4 ms in Film and 24.1 ms in Lively. These are render costs.

The embedded preview sometimes left one second between display ticks even with rendering stopped. If a tick is 160 ms late while the stage is awake, visible and focused, a timer takes that tick. For the next 1.5 seconds it covers gaps longer than 33 ms. The first callback cancels the other. Both go through three's animation driver, so depth, fog and Film advance together.

With the guard, focused Side street at 984 x 684 on WebGPU ran at 29.7 fps in Film and 30.5 fps in Lively over 400 frames each. Film on WebGL2 ran at 23.3 fps over 240 frames. The stage stopped drawing and suspended audio in Musings.

Measured 2026-12-19 at 1249 x 784, WebGPU, GPU waited for: 5.5 to 6 ms a frame, of which the flakes take about 1 ms. Film adds under 1 ms (993 x 752). A full storm with the fog and the shop's beams takes 10.5 ms (1456 x 1255). With the finished street (490,000 triangles) and Tom's defaults at storm 0.4: 6.1 ms at 1258 x 1112, 4.5 ms zoomed in. A fast sweep takes 4 ms of CPU a frame, 6 ms at worst 5%. The blade is at most 0.06 s behind a quick hand, and the hand has it back 0.07 s after it lets go.

Measured 2026-12-20, WebGPU, at 1309 x 1068, with the flat filling the frame, the GPU waited for: the light rooms take about 1 ms a frame. They load 22 files, 950 KB before compression, in the background. Sonder's full rooms take 1.4 ms more. Their first frame took 20 s to compile in the background and held the page for 0.9 s.

Measured 2026-12-28 at 995 x 743 on WebGPU, the GPU waited for, while other jobs held the graphics chip at 91%: Crossing 25 to 30 ms, Side street 15 to 21, Roof 19 to 24, Inside 10 to 13, the door cut 8 to 12. Film held 28 to 30 fps. The Blender parts cost the same as the old ones (17.9 against 18.3 ms). The first frame came after 1.4 to 1.5 s from the local server. The live site's ten largest start files came in 0.5 s here.

## Sign-off check, 2026-12-28

| Check | Result |
|---|---|
| Sizes 1280 x 800, 375 x 812, 812 x 375 | Stage, bar, How to play and the article fit |
| Tap, drag, quick drag, flick by touch, arrows | The snow moves |
| Pan, right-drag, wheel, pinch, Home, V, View | The camera moves; V goes through all eight views |
| Settings, How to play, article, clock, sound | Each works and closes; choices are stored |
| Dev | Opens with no error; no Fog row |
| Reduced motion | No opening, no drift, no frames at rest; the shovel and V work |
| Hidden tab | No frames; the sound stops and comes back |
| Slow TV and sleep | Frames change; asleep there are no frames and no sound; a press wakes it |
| Sound | Muted on a first visit; no audio starts |

## State and storage

`stimming.depanneur.look` keeps the Look.

`stimming.depanneur.posters.slot0` through `slot6` keep the seven picks. A new visit with no picks starts with Quartier.

## Attributions

Street reference: [rue Villeneuve, Images Montréal](https://imtl.org/rue_montreal.php?rue=Villeneuve). In the toy, rue Villeneuve Ouest meets the fictional chaussée C. Maridat. Both enamel signs sit flat against the brick above the canopy and catch its light until the light box goes dark. Gaston's missing-cat notice in the front window uses `gaston.webp`, generated with the Codex CLI and scaled to 432 × 576.

The light boxes read DÉPANNEUR VILLENEUVE, BIÈRE ET VIN and TABAGIE • LOTO. Two rows of tubes shine through each acrylic face. The red OUVERT neon lights the frame and canopy. At closing the emission stops. The worn acrylic still reflects the street.

The street lamps follow the long *col de cygne* and glass bowl in [Denis Giroux's Montréal photograph](https://denisgiroux.ca/galleries/villes/montreal_1970/photos/Denis_Giroux_Image-3-.jpg). Tom chose the orange sodium light for these fixtures. The bowls, fog, snow and lens use the same lamp positions.

Condensation collects at the seals and sills of the shop windows and door. Only a light haze covers the centres. Drops leave narrow clear trails across the mist. The condensation catches street light. Its backlight drops with each row of tubes and goes out with the last one. Air trapped in the ice clouds the roots more than the ribbed tips. The plume takes its light from the sky and the street.

The payment stack uses Chargex and Visa together, as in the [17 September 1977 supplement to La Presse](https://numerique.banq.qc.ca/patrimoine/details/52327/2610726), above Master Charge and American Express.

## Tests and QA

`tests/depanneur-shift.test.mjs`: the clock, closing lights, rush before 23:00, paths past the racks, handovers at the counter, matching coats on both sides of the door and space between walkers.

`tests/depanneur-posters.test.mjs`: both sets fill the seven slots. Each print fits tall and wide glass without distortion. Clear removes the print from the light mask.

`tests/depanneur-snow.test.mjs`: the blade keeps the snow's volume, scrapes to the ground and stops at the car, crates, bags and paper box. A throw clears a deep bank. The tests also cover slopes, tyre tracks, motion history, snowfall, light levels and reflections. `tests/devwires.test.mjs` checks the toy's links. `tests/fogvolume-tsl.test.mjs` checks the rushing fog. `tests/depanneur-opening.test.mjs` checks the opening's cuts, its end and its skip. `tests/depanneur-camera.test.mjs` checks the lean, the hold, pan damping, the fixed lens, the cut, reduced motion and clearance at every view.

`tests/depanneur-flat.test.mjs`: 5 tests. Each window looks into one room, fits its wall and has its cover; the rooms do not overlap; the shared rows hold the module's defaults.

## Known issues

- The door opens only in the opening's own cut. At other times customers fade at the threshold.
- No loop and no share card yet: `tools/loops.mjs` and `tools/sharecards.mjs` launch a browser, so Tom runs them.
- With reduced motion the picture stands in the full storm, so the houses are faint.
- Beyond the dressed sills, the light rooms draw walls, a lamp, curtains, blinds and a TV's glow. Furniture deeper inside needs the full rooms; a person also needs their figures.
- A check that draws by hand in a hidden tab shows the fog and the flakes on black. Three.js draws a scene pass once per screen frame, and a hidden tab has none. Bring the tab to the front to check.

## Legacy build

None.

## History

- 2026-12-19: the design, the blockout, Tom's pick of the corner, the shovel, the snow's look and the snowfall (`stimming-sayr`).
- 2026-12-19: the full shared weather and Film, linked through `DEV_WIRES` (`stimming-ga5a`).
- 2026-12-19: the snow stopped shaking (`stimming-zh8q`); the blade carries, spills and throws a load (`stimming-j0it`).
- 2026-12-19: Whiteout's rushing fog, through its shared WebGPU twin (`stimming-444t`).
- 2026-12-19: the fog stands in the street: drifts, its path round the shop, light and shade (`stimming-444t`). Light levels and window shadows (`stimming-fs8o`).
- 2026-12-19: the camera sways, leans and zooms; the street, the cars and the lamps are modelled; Tom's Dev values are the defaults, storm aside.
- 2026-12-19: seven film views on V; the bounce light has its Dev rows and preset.
- 2026-12-20: glints, drifting crystals and icicles (`stimming-ngzr`).
- 2026-12-20: the corner building is modelled, with Sonder's rooms behind its windows (`stimming-hv9i`, `stimming-q9tn`).
- 2026-12-20: on the Slate, with a menu icon from round `depanneur-2` (`stimming-6qvu`; Tom: "pls put this toy on the slate -- come up with icon for it", then "a more iconic, nightly, Montréal inspired icon").
- 2026-12-22: the menu shows Vitrine MTL, A from `depanneur-4` (`stimming-38qs`). The pointer clears the mist over the MTL print and the shop's Bingo and Café posters. The glass fogs up again when the pointer leaves. The intro uses the matching luminance mask in `shared/emblems/depanneur.svg` (`stimming-qtiy`).
- 2026-12-28: the shop front, the stair, the street objects and the cars come from Blender; the shop closes light by light (`stimming-c7n3`, `stimming-sha4`).
- 2026-12-28: no Fog, a new shovel, the Inside view, the door cut, the sign-off check and a new still (`stimming-kuqc`).
