# Parcel sorter (`sorter/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None |
| Motto | None |
| Shelf | Main, number 106, alpha, toy version 1.5 (Tom, 2026-12-07); on Slate |
| Stage | Alpha (Tom, 2026-12-07) |
| Series | None |
| Accent | `oklch(0.72 0.12 60)` |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A huge automated sorting hall. Each box has a source, a route and an end: a dock door, belts, a chute, a cage and a van. You watch, or ride one box.
It is the default page (Tom, 2026-12-24). In the code it is the hub. The first hall is at `?hall`, and the small station that you work by hand is at `?station`.

## Rules

- The hall sorts by itself. Nothing in it can fail.
- The timetables stay pure. The tests use them.
- No sound without Tom's yes.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | Time (segments): Dawn, Day, Dusk, Night |
| Actions | `Ride` (F), `View` (V) |
| Slider | None |
| How to play | Tap a box, F, Esc, watch, V, 1 to 9, 0, time, pace |
| Settings | View, Pace, Look, Quality and Reset |
| Dev (`?dev`) | Light, Lamps, Surfaces, Air, Camera, Ride, one group for each event, and one for each shared module |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | A box: rides it. Elsewhere: gets off |
| Drag | None |
| Keys | F ride, V view, 1 to 9 views, 0 cuts, Esc gets off |
| Wheel, pinch, tilt | None |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three; addons `BufferGeometryUtils`, `UnrealBloomPass` and `Pass` (the station also uses `RoomEnvironment`) |
| Importmap | Word for word |
<!-- /gen:stack -->

A lit 3D hall seen by a camera, so three.js.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `onQuality`, `onReducedChange`, `pixelRatio`, `reduced`, `whenVisible`, `stage`, `pageReady` |
| `shared/intro.js` | `intro` |
| `shared/daytime.js` | `dayClock` |
| `shared/surfaces-gl.ts` | `makeSurfacesGL` |
| `shared/three-post.js`, `shared/threepost-fx.js`, `shared/flashguard-three.js` | `bloomPass`, `THREEPOST_FX` |
| `shared/film.js`, `shared/film-gl.js`, `shared/film-dev.js` | `filmClock`, `makeFilm`, `filmRows` |
| `shared/clouds.js`, `shared/clouds-fx.js` | `CLOUDS`, `CLOUDLIGHT_FX` |
| `shared/smoke.js`, `shared/smoke-fx.js` | `SMOKE`, `SMOKE_FX` |
| `shared/volnoise.js`, `shared/volnoise-fx.js` | `volTex`, `VOLNOISE_FX` |
| `shared/devrows.js`, `shared/fx-presets.js` | `moduleRows`, `readRows`, `fxPreset` |
<!-- /gen:shared -->

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 85 | The page |
| `src/main.ts` | 8 | Picks the hub, the first hall or the station |
| `src/setup.ts` | 36 | Stage, renderer, intro; all three use it |
<!-- /gen:files -->

The other files are listed under "The hub", "The first hall" and "The station".

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio` |
| Slow-frame step | Over 1/38 s for 2 s drops the pixel ratio; it starts 4 s into play |
| Idle | 60 s after the last input the belts ease to a stop and the loop ends. A ride holds it awake |
| Reduced motion | No cuts by themselves and no camera drift. The belts still run |
| Start-up | Shell default |
| Measured | 2026-12-24, in-app pane, hidden: first frame 1.7 s cached. At High quality, 2528 x 1568 px, 11 to 29 ms a frame in one pass and up to 46 ms in the next. Triangles: 0.5 to 2.2 million by view. Not measured in a normal window or on a phone |
| Start | Shader error checks are off except under `?dev`; this takes about 0.3 s off the first frame |

`?time=<id>` opens one hour, `?view=<id>` one view, and `?sleep=<ms>` shortens the sleep, for QA.

## State and storage

| Key | Holds |
|---|---|
| `stimming.sorter.time` | The time of day, in both halls |
| `stimming.sorter.beltPace` | The pace in both halls: `calm`, `busy` or `rush` |
| `stimming.sorter.look` | The hub's look: `lively` or `film` |
| `stimming.sorter.pace` | The station's pace |
| `stimming.sorter.best` | The station's most parcels sorted in a row |

## The hub

The default page (bean `stimming-by1h`; Tom, 2026-12-23: 'go fucking ham and ensure all maekse ense').
Each box has a source, a route and an end. Each stage is built and has physically based surfaces; the loop track is still a plain shape.

Tom's picks, 2026-12-23: a full real flow; vans at outbound docks; pits become real drops onto a takeaway belt; routing codes.
Then, on the boxes: 'we'd want fun boxes with colours -- kind of like the icon -- this isnt an entirely serious thing -- also where are my spiral and multi tier conveyors'.
Then, on the size: 'make this a megalomaniac proportions like insane'.
Machines then filled every open spot, at his ask. He took them out the same day: 'tis iw way too much -- ring back empty space'. The floor, the far field and the decks keep open space.

| Stage | What | State |
|---|---|---|
| Inbound docks | 27 doors on the left wall, one a 12 m bay: an open door leaf, a trailer with its load, a dock plate, bollards, a three-section boom | Built |
| Collectors | Five stepped belts in steel beds. Three have an incline and a transfer to a loop; two feed the spiral lifts. | Built |
| Upper tiers | Two spiral lifts take boxes up to 18 m and 21.5 m. A mixed line runs along each side of the hall; the right one crosses on two hung bridges. 15 spiral towers bring boxes down to three sorted tiers a side. The left tiers stand on racks; the right ones hang from girders, over the staging lanes. | Built |
| Megastructure | The hall is 520 m wide, 1288 m long and 190 m high. Twelve decks a side, each with one sorted giant belt. Coils join the decks of a block, 17 bridges cross the void, and three cores of six belts stand past the sorting floor. The giant boxes are the same boxes, 1.8 to 14 times as large. | Built |
| Induction | One supply belt a loop, with a platform and a stair; a scan tunnel with cameras, lamps and a red scan line that lights each box; two angled lines of three short belts | Built |
| Loop sorters | Three loops, 644 carriers each; a carrier has a cross belt, two rollers and a link, and holds one box at most | Carriers built; track is a plain shape |
| Chutes and cages | 466 chutes a loop, each a slide with cheeks. 456 end in a cage. A cage shows one box for each parcel that lands in it. | Built |
| Line-haul drops | Ten chutes a loop drop into a trench. A takeaway belt carries the boxes under the floor. About 22% of boxes go here. | Built |
| Tuggers and staging | A tugger brings an empty cage from the row of empties, swaps it in a quiet gap of the chute, and parks the full cage in a staging lane of its van's bay. A chute that gets no box keeps one empty cage. | Built |
| Boxes and codes | Four cartons and two mailers, in the two inks of their zone: a kraft box with the icon's two-ink sticker, or a box in plain ink, stripes, dots or a ribbon. The loops are mixed; a cage holds one colour. A thermal label shows the route code, bars and the zone's first ink. The same code is on the chute's board, the cage's cards and the bay's board. | Built |
| Van lane | 62 slanted bays on the right wall, two vans in turn at each. A van comes from the far gate, backs up to its ramp and opens its doors. One loader takes up to four cages up the ramp. The doors shut, and the van leaves by the near gate. | Built |

- `src/hub/flow.ts`, `tiers.ts`, `yard.ts`, `bays.ts`, `goods.ts`, `mega.ts`, `fall.ts`, `walk.ts`, `cat.ts`, `catshape.ts`, `sneeze.ts`, `house.ts`, `trip.ts` and `view.ts` stay pure. The tests use them: `tests/sorter-hub.test.mjs`, `tests/sorter-mega.test.mjs`, `tests/sorter-fall.test.mjs`, `tests/sorter-walk.test.mjs`, `tests/sorter-cat.test.mjs`, `tests/sorter-sneeze.test.mjs`, `tests/sorter-house.test.mjs`, `tests/sorter-ride.test.mjs`, `tests/sorter-view.test.mjs`.
- `src/hub/parcels.ts` repeats the paths of `flow.ts` and `hopAt` of `sneeze.ts` in its vertex shader. `src/hub/tierboxes.ts` repeats those of `tiers.ts`. `src/hub/megalines.ts` repeats `lineAt` of `mega.ts`. `src/hub/cages.ts` repeats those of `yard.ts` and `wayLoad` of `bays.ts`. Change both together.
- The CPU sets the vans and the loaders in view from `bays.ts` each frame.
- `pack.ts` draws only the moving copies that the camera can see: cages, their stock, tuggers, carriers, giant boxes and vans. The vertex shader moves them, so the CPU finds their places with the same pure files. One list serves for up to 1 m of run, 0.6 m of eye travel and a small turn; `view.ts` has the margins. The picture is the same to the pixel.
- A code reads `K33-07`: zone K, van bay 33, chute 7 of that bay. Eight zones have a letter and two bright inks. `X01-07` is line haul from loop 1, in white and red, `N02-03` is the second tier on the left, by its third tower; `S` is the right side. `L05` is the fifth deck on the left. `D07` is a dock door, `---` is a chute with no box. All codes are made up.
- A box keeps its kind, seed and code from the trailer to the van. Its fall into the cage is in `src/hub/goods.ts` and repeats in `src/hub/cages.ts`. Change both together.
- Labels and boards draw from one glyph atlas in Iosevka Term Slab ExtraBold (800).
- One clock drives all: the metres a carrier has moved. Every belt runs at carrier speed.
- A box lives for two laps: dock, collector, incline, transfer, supply, induction, carrier, chute, cage. The cage then takes its stock to a van.
- A box on the upper tiers goes: dock, collector, lift, mixed line, tower, tier. It leaves by a hatch at the far end. The near towers take the most boxes.
- A giant belt's length is a whole share of the clock's period, so its boxes loop without a jump. Its ends hide in housings.
- The hub has its own building. It takes the roof, the materials and the view logic from `src/hall/`; the roof's size is a parameter. So the first hall's files stay.
- `skins.ts` puts `shared/surfaces-gl.ts` on every lit material after the build: slab, cast concrete, paint, bare steel, rubber, ribbed sheet. A box gets card fibre, soft edges and a slight bulge.
- The surfaces are calm on purpose: few chips, faint stains, low relief. Past 90 m a surface is its plain colour. The Dev sheet has them in the Surfaces group.
- `air.ts` lights the dust in the air (Tom, 2026-12-23: 'lets bring in volumetrics where needed'). Sun and moon shafts fall under the roof strips and follow the hour. A soft cone hangs under each gantry lamp when the lamps are on. Each surface adds the light in front of it, so there is no extra pass.
- The shafts take their look from `shared/clouds.js` (`clShaftLook`). Nothing blocks a shaft: it goes through the bridges. The Dev sheet has the Air and Clouds groups.
- `lamplight.ts` lets the lamps light the hall (Tom, 2026-12-23: 'Start the lamps'). There are thousands of lamps, so each row counts as one long line of light: the gantry rows, the row under each deck, and the lamps under the core belts. The light falls off with distance, a deck's edge cuts it, and steel, paint and glass reflect the row. By day and at dusk the lamps are off, so those hours keep their look.
- A height map of the still parts, drawn once at the start, gives the lamps' shade under chutes and tracks. Moving boxes, cages and vans are not in it, so they cast no lamp shade. The Dev sheet has the Lamps group.
- `glow.ts` puts a soft glow round the lamps (Tom, 2026-12-23: 'Start the glow'). It is the shared bloom of `shared/three-post.ts`, without lens dirt and without the warm red. Only the hall's lamps feed it: a lamp writes alpha 0, so the canvas alpha shows which lamps are in view. Boxes, vans, windows and sky cannot glow, and the picture under the glow keeps its tones.
- With the lamps off, by day and at dusk, the glow does not run and the frame is a plain draw. The Dev sheet has the Bloom, grade and depth of field group: Strength, Radius, Threshold and Lens dirt. Their values are in the `sorter` row of `shared/fx-presets.js` (Tom, 2026-12-23: 'Add the row').
- `film.ts` adds the Look setting (Tom, 2026-12-23: 'Start the Film look'): Lively (the default) or Film. Film is the shared Film of `shared/film-gl.ts` at its own values: 30 frames a second, a light blend, grain, colour split, halation and roll-off. It draws after the glow. The intro always plays in Film.
- Film's blur follows camera turns only, because some views ride with a box. Moving boxes blend and do not blur. A cut drops the last frame. With reduced motion Film does not draw. The Dev sheet has the Film and Lens groups.
- The slow falling box (Tom, 2026-12-23: 'Slow falling box'): a real giant box slides off a high bridge, tips over the rail, falls 147 m in 44 s with one slow turn, and lands on a corner in a dust cloud. The first comes after 25 s, the next 200 s after each end. Its place on the belt stays empty until that place comes round to the start.
- The fall takes over the cuts until 15 s after the landing. The Falling box view starts one at once. With reduced motion the cuts stay, and that view stands still on the floor.
- `dust.ts` marches the cloud in the toy, with the light of `shared/smoke.js` and the noise of `shared/volnoise.ts`. The light's values are in the `sorter` row of `shared/fx-presets.js`. The box has its own soft shadow, because the hub's shadow map is still. The Dev sheet has the Falling box and Landing dust groups, and one group for each shared module.
- The box with legs (Tom, 2026-12-23: 'Box with legs'): a real box on a loop gets two long legs and red boots, steps off its carrier and walks over the full cages to a `---` chute. It stands over the slide, sits, pulls its legs in and slides into the empty cage. The walk takes about 35 s. The first comes after 140 s, the next 220 s after each end.
- The box's place on the carrier and in its own cage stays empty for that trip. The two `---` cages take turns and keep up to eight walkers each. A full cage is empty again at its next walk.
- `walk.ts` picks a box whose way is clear: no cage or tugger meets a foot, and cages hide the box from the camera for a short time only.
- An event takes over the cuts while it lasts, and the other events wait for at least 20 s after it. Two events never start together. The Box with legs view starts a walk at once. With reduced motion the cuts stay, and that view stands still at the chute. The Dev sheet has the Box with legs group.
- The cat (Tom, 2026-12-23: 'Cat on a carrier', 'make the cat black'): a black cat sleeps on carrier 434 of the middle loop and rides it all day. That carrier takes no box on either lap. The cat breathes; now and then an ear twitches or the tail tip lifts. With reduced motion it only breathes.
- The cat is drawn in code, with no model file: soft round parts make one skin, and 26 000 real hairs grow on it. Past 22 m the hair does not draw.
- The Cat on a carrier view rides with the cat. With reduced motion the eye stands still over the track and moves on every 12 m. The Dev sheet has the Cat on a carrier group.
- The sneezing box (Tom, 2026-12-23: 'Sneezing box'): a real box on an outer loop takes three breaths, each one deeper, and sneezes. Its lid bursts open and packing foam lands on the empty carrier in front. Each box within 30 m hops, in a wave of 11 m/s that starts at the sneezer.
- The sneezer then rides on as a plain box. The first sneeze comes after 80 s, the next 190 s after each end. The two outer loops take turns; the cat's loop never hops. It has no sound.
- `sneeze.ts` picks a box with an empty carrier in front and a full row behind it. The Sneezing box view asks for a sneeze at once and rides beside the box. With reduced motion the eye stands still at metre 75. The Dev sheet has the Sneezing box group.
- The house-size box (Tom, 2026-12-23: 'Build the big box'): a box of 20 by 25 m, 17 m tall, leaves a housing under the roof and comes down in front of the first core on four cables. All belts, tuggers and vans stop. The bridge in its way opens in two leaves, the box passes and sinks into a pit in the floor, the bridge shuts, and the belts start again. The belts stand still for about 36 s.
- The first comes after 260 s, the next 420 s after each end. It waits until no small event runs, because those count on a steady belt. It has no sound.
- No box may stand on the leaves, so the two belts of that bridge have bare stretches (`DRAW` in `mega.ts`). The belts always stop with a bare stretch in the middle.
- The House-size box view starts one at once; a held view gets the next after 12 s. When the cuts or a new view start it, the belts skip to the right place at that cut. Other held views never stop the belts. With reduced motion the cuts stay, and that view stands still in front of the bridge. The Dev sheet has the House-size box group.
- The Ride (plan step 10): the camera goes with one box from its trailer to its van. F picks a tall box that is about to leave its door; a tap on a box rides that one from where it is. A white frame marks it, and a faint one shows it through booms and cage bars.
- A ride has up to five scenes: the belts, the cage in the aisle, the lane, the way up the ramp, the van that drives off. A line-haul box ends at its slot in the floor. A cut parts two scenes, and the belts skip the long wait there. A picked ride takes about three minutes at Busy.
- Esc, V, a digit or a tap on no box gets off, and the end of the trip gives the cuts back. The events wait while a ride runs, and the hall does not go to sleep.
- The camera's place depends on the box's place only, so a change of pace never jerks it. A tapped box within 24 m gets a glide of 1.8 s; a farther one gets a cut. With reduced motion the eye stands still and moves on every 8 m, or 14 m in the lane.
- The still shadows draw again every 10 m, round the box. The Dev sheet has the Ride group; Go to share of trip steps through a ride.
- The views come in the order of the chain: whole hall, docks, scan, induction, loop, cat, chutes, cages, staging, vans, drops. Then come the upper tiers, the core and the events.

| File | Role |
|---|---|
| `src/hub/flow.ts` | Pure layout and timetable of the boxes |
| `src/hub/tiers.ts` | Pure layout and timetable of the upper tiers |
| `src/hub/yard.ts` | Pure timetable of cages and tuggers; picks each cage's bay |
| `src/hub/bays.ts` | Pure layout and timetable of vans, bays and loaders |
| `src/hub/goods.ts` | Pure: kinds of box, route codes, the pile in a cage |
| `src/hub/labels.ts` | Glyph atlas, label and board shaders, box shapes |
| `src/hub/signs.ts` | Boards at chutes, bays and dock doors |
| `src/hub/parcels.ts` | GPU boxes and carriers |
| `src/hub/view.ts` | Pure: what the camera sees, and how long a list of copies serves |
| `src/hub/pack.ts` | Draws only the moving copies in view |
| `src/hub/tierboxes.ts` | GPU boxes on the upper tiers |
| `src/hub/towers.ts` | Lifts, towers, tiers, racks, hangers, bridges |
| `src/hub/mega.ts` | Pure layout of decks, giant belts, coils, bridges, cores |
| `src/hub/megalines.ts` | GPU giant boxes, their belts, bridges and cores |
| `src/hub/fall.ts` | Pure timetable and path of the falling box |
| `src/hub/fallbox.ts` | The falling box and its soft shadow |
| `src/hub/dust.ts` | The dust cloud at the landing |
| `src/hub/walk.ts` | Pure timing, gait, pose and camera of the box with legs |
| `src/hub/walkbox.ts` | The box with legs, its boots and soft shadows, and the walkers in the cages |
| `src/hub/cat.ts` | Pure carrier, ride, sleep and camera of the cat |
| `src/hub/catshape.ts` | Pure shape of the cat: its soft parts, skin, face, ears, coat colours and hairs |
| `src/hub/catskin.ts` | Draws the cat, its breath, ears, tail and soft shadow |
| `src/hub/sneeze.ts` | Pure timing, pose, hop, foam and camera of the sneezing box |
| `src/hub/sneezebox.ts` | The sneezing box, its lid, foam and soft shadows |
| `src/hub/house.ts` | Pure timing, belt stop, way down and camera of the house-size box |
| `src/hub/housebox.ts` | The house-size box, its cables and climbers, the housing, the pit and the bridge that opens |
| `src/hub/shell.ts` | Dock walls, decks, girders, gantries, pylons, trusses |
| `src/hub/track.ts` | Floor and paint, tracks, chutes, the row of empties |
| `src/hub/cages.ts` | GPU cages, their stock and the tuggers |
| `src/hub/drops.ts` | Trenches, takeaway belts, rails |
| `src/hub/vans.ts` | Vans, ramps, loaders, the two gates |
| `src/hub/induct.ts` | Transfer, supply belt, scan tunnel, angled belts, platform |
| `src/hub/docks.ts` | Wall openings, trailers, doors, booms, collectors, inclines |
| `src/hub/build.ts` | Scene and lights |
| `src/hub/skins.ts` | The shared surfaces on each material |
| `src/hub/air.ts` | Sun shafts and lamp cones in the dust |
| `src/hub/lamplight.ts` | The lamps' light on each material, and the map of their shade |
| `src/hub/glow.ts` | Draws the frame, and the glow round the lamps |
| `src/hub/film.ts` | The Look setting and the shared Film over the frame |
| `src/hub/day.ts` | Time of day and shadows |
| `src/hub/trip.ts` | Pure scenes, box places and camera places of a ride; picks a good box |
| `src/hub/ride.ts` | The ride: tap, frame round the box, glide, cuts |
| `src/hub/cuts.ts` | 22 views; keys 1 to 9 hold the first nine; the four events take over the cuts |
| `src/hub/run.ts` | Boot, camera, bar, loop |

## The first hall (`?hall`)

Thousands of parcels ride belts, gates send them off by colour, and they sink into pits. It was the default page from 2026-12-06 to 2026-12-24.
Its bar is the hub's, without Look. Keys 1 to 7 hold its views. The Dev sheet has Light and Camera.

### Direction

Tom, 2026-12-06: 'shenzen style pls -- automated -- massive hyper', then
'lets pbr, use smart instancing -- and get a better layout -- better shadig -- massive -- skylights -- we can have ToD as well',
then 'a little more of a realistic bus pleas with auto sorting -- lets have a total of 12 colours -- combiend clours too etc'.
Then 'have the boxs i nteh receptacles slowly go into the pits below ... do a good bprpass on the architecuter ... some cuts of the different angles of the buses'.
Then 'Ride a parcel'.
Claude reads "bus" as a main bus; Tom has not confirmed.

| Part | What |
|---|---|
| Main bus | Eight belts side by side, 21 wheel sorters, a chute and three cages each side, a sign with the station's ink |
| Inks | Twelve: six solid, six combined (`src/hall/inks.ts`) |
| Side lanes | 4 floor lanes, 40 on four deck levels, 46 gates each with a swing arm |
| Overhead | A loop sorter, 10 spiral chutes, 3 bridges |
| Roof | Skylights every 24 m, trusses, side windows, sun shafts, lamp rows, stars |
| Time of day | Dawn, Day, Dusk (default), Night on the bar; `shared/daytime.js` |
| Pace | In Settings: Calm, Busy, Rush |
| Pits | Under the bus and atrium receptacles: boxes sink out of sight; a lit strip shows the ink |
| Building | Portal frames, I-beam columns, concrete and ribbed walls, ducts, sprinkler pipes, deck rails, a lit control room |
| Views | Seven cuts that run by themselves, 11 s each: hall, bus, sorter, pit, above, loop, decks |
| Ride | Tap a bus box, or press F (Ride): the camera follows it across the sorter, down the chute and over its pit. A white frame marks the box. Esc, a tap elsewhere, V or 1 to 7 gets off |
| Hands | Tap a box; V or View holds a view; keys 1 to 7, and 0 lets the cuts run |

### Files

| File | Lines | Role |
|---|---|---|
| `src/hall/run.ts` | 214 | Boot, camera, bar, loop |
| `src/hall/build.ts` | 36 | Scene and lights |
| `src/hall/flow.ts` | 164 | Pure layout and paths |
| `src/hall/parcels.ts` | 162 | GPU parcels |
| `src/hall/arms.ts` | 37 | Gate arms |
| `src/hall/lanes.ts` | 95 | Side lanes and cages |
| `src/hall/bus.ts` | 74 | Main bus |
| `src/hall/structure.ts` | 101 | Loop sorter, spirals, bridges, racks |
| `src/hall/roof.ts` | 129 | Skylights, shafts, lamps, stars |
| `src/hall/architecture.ts` | 119 | Frames, walls, ducts, control room |
| `src/hall/pits.ts` | 96 | Floor holes and shafts |
| `src/hall/inks.ts` | 10 | Twelve inks |
| `src/hall/surfaces.ts` | 130 | Painted textures |
| `src/hall/maps.ts` | 35 | Normal maps |
| `src/hall/env.ts` | 33 | Reflection room |
| `src/hall/daylight.ts` | 88 | Time of day and shadows |
| `src/hall/cuts.ts` | 65 | Seven camera views |
| `src/hall/ride.ts` | 105 | Ride a parcel |
| `src/hall/parts.ts` | 41 | Instanced copies |

### Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | Depth map | PCF | The sun; redraws only when the hour or view changes |
| Scene | Screen | Standard materials, patched for moving parcels | Everything |

- Parcels move in the vertex shader (`parcels.ts`). The CPU sends belt distances only.
- `flow.ts` holds the same paths in TypeScript, and the tests use it.
- Still shapes are instanced in 90 m blocks, so the camera can skip blocks. Far cages are simpler.
- The sun's shadow map redraws only when the hour or the view changes; a near view gets finer shadows.
- Reduced motion: no cuts by themselves and no camera drift.

## The station (`?station`)

The first toy of this page. It stays until Tom says to remove it.

### Idea

A small parcel hub at night. Parcels ride a belt past two gates to three cages.
You flip the gates, so each parcel lands in the cage of its label colour.

### Rules

- The belt logic stays pure in `src/belts.ts`, with no three.js import.
- A gate decides at the moment a parcel reaches it. A later flip does not move it.
- This toy is about flow and timing. It is not a tile puzzle (Robot car park).
- A right cage adds one to the run. A wrong cage or a jam ends it.
- A jam: a gate arm closes on a parcel less than 1.1 units past it. An opening arm never jams.
- A jammed gate holds the parcels behind it. A tap frees it and leaves it straight.
- No sound without Tom's yes.

### Direction

A hub at night, seen at an angle from above. Belts, two gates, three cages, work lamps. No neon.
The dock wall, floor paint, racks and pallets are quiet: no clutter box carries a colour label.

### Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | Pace (segments): Calm, Busy, Rush |
| Actions | `Reset` (R): empties the hub and opens both gates straight |
| Slider | None |
| How to play | Tap a gate, 1 2, colours, in a row, jam, R |
| Settings | Quality and Reset |
| Dev (`?dev`) | Gates: snap, bounce. Light: key, fill, work lamps, haze, exposure. Camera: bearing, elevation, distance, look, lens, fit |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Near a gate: flips it, on the press; frees it when jammed |
| Drag | None |
| Keys | 1 far gate, 2 near gate, R reset |
| Wheel, pinch, tilt | None |

### Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Shadow | 2048 and two 1024 depth | PCF | Key and two work lamp shadows |
| Scene | Screen | Standard materials, ACES | Everything |
| Haze | Screen | Additive cone shader | A soft beam under each lamp |

#### Uniforms

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uAmount` | float | Haze strength in the lamp beams | 0 to 0.3, 0.11 |

### Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio` |
| Slow-frame step | Own watch: over 1/38 s for 2 s drops the pixel ratio; it starts 4 s into play |
| Idle | 60 s after the last input the belts ease to a stop and the loop ends |
| Reduced motion | The gates do not overshoot; parcels do not bounce and turn little; cage marks hold still; the jam arm glows steady. The belts still run: they are the game |
| Start-up | Shell default |
| Measured | 2026-12-06, in-app pane: first frame 0.7 to 1.3 s, also with fresh shaders. Three loads took 4.2 to 6.5 s, with the pane or machine busy |

A stage under 480 px high widens the lens and lifts the hub clear of the bar.
`?sleep=<ms>` shortens the sleep for QA.

### Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `src/station.ts` | 41 | Boot |
| `src/setup.ts` | 36 | Stage, renderer, intro |
| `src/state.ts` | 16 | Shared values |
| `src/belts.ts` | 213 | Pure belts, gates, parcels, cages |
| `src/loop.ts` | 62 | Frame loop, sleep, reset |
| `src/view.ts` | 48 | Camera, size, slow-frame step |
| `src/input.ts` | 57 | Tap and key input |
| `src/env.ts` | 15 | Reflection room |
| `src/ui/bar.ts` | 68 | Bar spec |
| `src/ui/hud.ts` | 86 | Run and best, cage marks, jam tags |
| `src/scene/world.ts` | 56 | Scene, night light, shared shapes |
| `src/scene/tex.ts` | 53 | Canvas textures |
| `src/scene/merge.ts` | 23 | Joins still parts per material |
| `src/scene/floor.ts` | 55 | Concrete and floor paint |
| `src/scene/hub.ts` | 111 | Dock wall and clutter |
| `src/scene/belt.ts` | 114 | Belts, frames, drums, feed hatch |
| `src/scene/gates.ts` | 92 | Gate arms and their spring |
| `src/scene/cages.ts` | 82 | Roll cages and label colours |
| `src/scene/lamps.ts` | 88 | Work lamps and haze |
| `src/scene/parcels.ts` | 120 | Parcels on the belt and the drop |
<!-- /gen:files -->

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170 and addons | Library | MIT | No |

## Tests and QA

`tests/sorter-hall.test.mjs`: the hall's paths, gates, inks and pits.
`tests/sorter-hub.test.mjs`: the hub's timetable: one box a carrier, no overlap, no jump, the right chute.
`tests/sorter-mega.test.mjs`: the giant belts: no jump, no overlap, clear of the building.
`tests/sorter-fall.test.mjs`: the falling box: no jump, slow, clear of the bridges, flat on the floor, and its hold on the cuts.
`tests/sorter-walk.test.mjs`: the box with legs: no jump, one foot planted, clear of track, cages and slides, a clear way soon at each pace, and one event at a time.
`tests/sorter-cat.test.mjs`: the cat: a carrier with no box, a smooth ride, a sleep with no jump, a shape that fits its belt, and a clear camera.
`tests/sorter-sneeze.test.mjs`: the sneezing box: no jump, a hop at real speed, foam that lands on the empty carrier, a full row at each pace, a box that comes back, and a smooth camera.
`tests/sorter-house.test.mjs`: the house-size box: no jump, a free way down, a bridge that is open in time, no box on its leaves, belts that stop and start evenly at each pace, and a smooth camera.
`tests/sorter-ride.test.mjs`: the ride: scenes in order, a box that never jumps and ends in its van, a smooth camera that keeps the box in the picture and clears the booms, and a still eye with reduced motion.
`tests/sorter-view.test.mjs`: the copies in view: no cage, tugger, carrier or giant box that shows is left out.
The hub, checked in the pane on 2026-12-24: 1280 x 800, 375 x 812 and 812 x 375 in every view and event, idle sleep and wake, reduced motion in every view, event and ride, and a lost and restored context at Day and Night, in Film, in a ride and asleep.
Not checked for the hub: a real phone, Safari, Firefox.
The default page, `?hall` and `?station` opened in the pane on 2026-12-24. The ride's ending in the first hall is checked by simulation only.

`tests/sorter-belts.test.mjs`: routing for each gate state, late flip, right or wrong cage, spawn gap and pace ramp, jam, release, queue and run.

Station, checked in the pane on 2026-12-06: 1280 px class desktop, 375 x 812, 812 x 375, a tap on a gate, idle sleep, a hidden tab, a lost and restored context, reduced motion.
Not checked: a real phone, Safari, Firefox, High quality under load.

## Known issues

- No sound: each one needs Tom's yes.
- In the first hall and the station, colour is the only mark on a label, a cage and a sign.
- The hub: belts do not scroll, two tuggers can pass through each other, vans have no drivers, and moving boxes, cages and vans cast no lamp shade.
- No favicon yet.
- The first frame with fresh shaders can pass the 3 s budget on a busy machine. Not measured on a phone.
- The toy's own class names take the `so-` prefix: the shell owns `.mark`.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/band8-interactive.md`, section 12 |
| Version | None |
