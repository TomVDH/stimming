---
# stimming-ivh5
title: 'East Van: the alley diorama in three.js WebGPU'
status: in-progress
type: task
priority: normal
tags:
    - toy:eastvan
created_at: 2026-12-25T08:48:45Z
updated_at: 2026-12-28T22:30:08Z
parent: stimming-fyt4
---

Tom, 2026-12-25: "I wanna build a diorama scene with three js of this alley", then "Mark a bean for the three js -- let's try with blender first here for the heck of it".

The eye stands in the alley between Venables and Adanac, 190 m east of the Drive (index D3-04 to C3-04). The blockout is `eastvan/spike-view.html?spot=drive`. The plan is `docs/plans/eastvan-view.md`: shared modules only, WebGPU first.

- [ ] Tom judges the Blender trial; what works there sets the target here
- [ ] Low houses in place of the big block on the right
- [ ] The inlet opens behind them; the mountains swing left (Tom decides)
- [x] Light and the Hour control ("Start the Hour control", 2026-12-27): dawn, noon, golden, dusk, night and a slider, with Vancouver's real sun and moon
- [x] Night in the lane ("Do the lamps", 2026-12-27): two street lamps, two garage lamps, evening windows; they come on at dusk
- [x] Step 6, weather ("Do step 6, then stop", 2026-12-27): cloud deck, fog over the inlet, rain, the Weather control
- [x] Step 8, lane dressing ("Do the lane dressing, wires and wet lane in rain", 2026-12-27): the power lines and house drops, the poles on the right side ("may wanna move the poles to the other side of the alley"), puddles with rain rings and a mirror
- [ ] A soaked film on the whole lane: the shared Wet ground needs a WebGPU half, and Tom's yes
- [x] Step 9, join the walk ("Do step 9, then stop", 2026-12-27): `openAlley()` in `eastvan/alley-view.js`, stop 6 of `eastvan/index.html`
- [x] Tom, 2026-12-27: "harbour centre needs to be redone altogether"; "our distant buildings need to be LoD ... more realistic rows on buildings": bands on the towers, a new Harbour Centre, no detail under a pixel up the lane
- [x] Tom, 2026-12-27: "need to see visible cross streets ith traffictoo" (`stimming-la07`)
- [x] The plan's step 10; step 7's lamps and windows are done too

## From the Blender trial (measured 2026-12-25)

- Tom asks if the scene can run with stimming's weather and shaders. Yes, when three.js draws it; Blender's own light and materials do not come over.
- Port the recipe, not the model: houses, garages, fences and poles are rules in `eastvan/blender/build.py`, so code makes them in the page. As plain GLB, alley and houses are 20.8 MB, over the size budget.
- Triangles: alley 117k, houses 161k, city 25k, land 166k. Plants draw 9.9 million and need far fewer trees, lighter far trees and less grass.
- Shared modules on WebGPU today: sky, clouds, rain and snow, fog, screen light, Film. Wet ground is WebGL2 only; a WebGPU twin needs its own bean and Tom's yes.
- The picture to match: `eastvan/blender/out/evening-composed.png` (local).

- After the cut (eastvan/blender/cut.py): 352k triangles drawn, 195k of them unique, 314k vertices, 13,641 plants placed as copies. The cut model may now be small enough to load as a file. Its compressed size is not measured.


## First WebGPU page, 2026-12-25

Tom: "Start three.js". eastvan/spike-alley.html draws the cut scene on WebGPU, and on WebGL2 with ?gl.
- The model loads as one file of 1.42 MB, so the recipe is not ported; only the paints are, in TSL (alley-paints.js). Their numbers come from build.py.
- Shared modules in use: the physical sky (atmosphere-tsl.ts), Colour grade (grade-tsl.ts), backend.ts. Daytime, Weather, clouds and rain are not joined yet.
- 365k triangles and 50 draw calls in a still frame. Shadows draw only after a move.
- Rough time on this Mac, with other work running (load 30 to 50) and a hidden pane: about 16 to 21 ms at 2560 by 1600, 5 to 7 ms at 1280 by 800. The pixels cost the time, not the triangles.
- Correction: 352k was a wrong count. Eight middle trees were left whole and not counted, so the cut was really 401k. They are cut now: 364k.
- Not there yet: soft shade in corners and under eaves, houses and poles mirrored in the puddles, the hour control, clouds and rain, glow round the sun.


- 2026-12-25, Tom: "Move the paints". The paints are the shared Surfaces now (stimming-tcaj), and their five knobs stand in this page's Dev column. Old against new, the same frame at 1280 by 800: 0.035% of the pixels changed, 0.009% by more than 2 of 255. Only the land's own mix of turf, town, forest, snow and sea stays in eastvan/alley-paints.js. This branch took in main and feature/stimming-tcaj.

## Soft shade, 2026-12-26

Tom: "Soft shade first". Then: "Something about the scene feels a bit busy still -- keep in mind we are fully ulling out of sinulated lighting from blender -- and instead doing the lighting with our sharecards -- we may iterate on this thing still".
- The shared Screen light (GTAO) shades eaves, corners and contacts. Its knobs stand in the Dev column, without AO falloff: that knob does nothing since three.js r186.
- Its smoothing replaces the 4x MSAA. A change draws 48 frames; at rest the page draws none.
- Plants take no soft shade: it turned thin blades and petals black.
- Works on WebGPU and on WebGL2. Not measured: speed. The pane was hidden and the Mac was busy.
- Found: the power lines between the poles never reached the page. `pack.py` reads meshes only, and the lines are curves. Fixed on 2026-12-27: `pack.py` writes the curves' points.
- `eastvan/blender/out/east-van-alley-look.blend` (local) is the copy open for Tom: no sun, plain colours, plants sorted by kind.

- [ ] Tom names what makes the scene busy; `build.py` takes the change

## Calm grass and a walk on Street View, 2026-12-26

Tom: "proeed -- keep petals for now". Then: "can you step thru an alley on google street view and record surroundings", "we re looking for a rESIDENTIAL alley", "with garages, old vehciles, random bushes and shrubs, random shit in the ally -- junk, funny things, weird things".
- The petals stay. The grass is calmer: tufts are close in colour, dark blades are lighter, and the normals lean to the sky (`leaf(..., shade, up)` in `build.py`). Shapes and counts are the same.
- `up` at 0.8 made the lawn too dark in the low sun, and yellow dandelions stood out. 0.6 keeps the warm light.
- Notes from five lanes: `docs/research/east-van-alleys/what-stands-in-a-lane.md`. No Google pictures are kept.
- Found: a real lane is a row of small garages on pale, cracked asphalt under many cables. Ours has a lawn, black wet asphalt and no cables.

- [ ] Tom picks what the scene takes from the notes, one change at a time
  - [x] Garages ("Garages first", 2026-12-26)
  - [x] Pale, dry, cracked asphalt ("Do the asphalt", 2026-12-26): the shared Fade knob, stimming-t3cd. Patches and tar seams come close to it in colour
  - [x] An old vehicle on the pad ("Add the pickup", 2026-12-26): the shared pickup, 5,900 triangles, drawn by the page and not packed. It is a traffic model: plain wheels, no cab inside, a modern shape. This close it looks simpler than the garages
  - [x] Tom's green sedan ("put my acura in the alley too always at a random spot", 2026-12-27): on every visit, at one of nine free spots, facing either way
  - [x] Junk, first round ("Start the junk", 2026-12-27), from the lane notes: a mattress, two tyres, a concrete pipe with cobbles, a pot of stones, a round mirror, a tarp on a load in the pickup
  - [x] The torn tent carport ("Build the carport", 2026-12-27): a bent frame, rags and a road-name board, over the free pad

## Garages, 2026-12-26

- Small garages stand on both sides, one or two to a lot: gable, hip or flat roof, one or two doors, muted walls. They replace a third of the lawn and the big grey garage.
- The alley drops 17% at first, so their roofs stay under the skyline, the cranes and the mountains.
- One green plank door wears black cover paint, as on the real lane.
- Lots draw from their own chance (`random.Random(5)`), and `R` then steps 829,231 draws, so trees and grass keep their places. A new draw from `R` before the plants moves them all.

## High quality models, 2026-12-26

Tom: "A lot of the buildings feel simplistic -- we need high quality models for garages and geometry in the alley -- we'll have to iterate on that."
- `eastvan/blender/kit.py` makes real parts: lapped boards, three-tab shingles with moss and repairs, a sagging ridge, rafter tails, gutter and downpipe, plank doors cut to the slope, a six-pane window, a vent, a lamp, a meter. `stage.py` renders one garage alone from six views.
- One garage is about 10,000 triangles. The cut keeps what the eye can see, so the whole scene stays at 339,000.
- Boards need a dark line under each lap: the eye looks down on the walls and never sees the undersides.
- [x] The first garage on the right, as the standard
- [x] Tom judges it: "Yes, do the others"
- [x] The other twelve near garages, each with its own look (`PLACED` in build.py). 355,000 triangles after the cut, 1.55 MB
- [x] Bins ("Bins first") and yellow bags ("then yellow plastic bags for paper trash"): four sizes, five colours of body and lid, some lids open on a sack; cans in blue boxes, paper in yellow bags. 364,000 triangles, 1.63 MB. The test's limit is 380,000
- [x] House roofs ("Do the roofs"): shingles in three sizes by distance, sagging ridges, repairs, moss, dormers, vents, flues, skylights, gutters, brick chimneys with clay pots, and porch roofs. 377,000 triangles, 1.76 MB
- [x] Paid for by the lawn: from 11.5 m on, a tuft is one triangle a blade (it was 15 m)
- [x] Houses ("houses need to be redone too -- at least 5 varieties"): six kinds in `houses.py`, seventeen looks, within 115 m. They are lifted on their lots so the windows look over the garages; the ridges end at the horizon, so the port and the mountains stay clear
- [x] Blossom: petals on the near trees have four corners, not five; far trees have five cards a twig, not eight. No tree moved: an old house and the dropped petals are still drawn from `R`, into a spare
- [x] Fences ("Do the fences"): six kinds and garden gates within 75 m. The long one on the right is a patchwork: old grey bays and one new cedar bay with lattice. 373,000 triangles, 1.60 MB
- [ ] Houses past 115 m keep the old plain shapes
- [ ] Garages past lot 6 still come from the old, plain rules

## Finish, 2026-12-27

Tom: "Do step 10, then stop". While the work ran, he asked: "are these cross streets realistic??"
- Their places and order are real: Salsbury Drive, Commercial Diversion (a trolley road), Commercial Drive's quiet north part, Woodland Drive, McLean Drive. The docs called the second one the Drive; that was wrong.
- Not real: too many cars on the side streets, no shops on the Diversion, no painted lines, and generic walks. Tom decides if they change.
- three.js r187 starts its own frame callback in every render, and it never stops. The View stops it when it rests.
- The Copernicus licence asks for the line for adapted data and a sentence on liability. Both are in now.

- 2026-12-27, Tom: "Hide the junk and tent". Both start hidden; the Scene group of the Dev sheet brings them back. The tarp in the pickup and the round mirror belong to the junk.

- 2026-12-27, Tom: "make the cross streets realistic 00 realistic car velocity". Commercial Diversion runs at about 48 km/h with cars in groups; the four local streets at about 30 with a car now and then; the hour sets how many. The walks take old, dark concrete.

- 2026-12-27, Tom: empty spaces before downtown, haze in layers, soft distance, light flicker. Trees along the real streets, roof machines, 2,570 far lamps, low and drifting haze, distance blur, twinkle. "move the street lamps one step down": the pole by the camera has no lamp now. Open: Scotia Tower; new roofs, less dusty, with real anisotropy.

- 2026-12-27, Tom: a longer alley before the first street (Salsbury Drive is out of the picture), free camera controls in Dev, "absolute slightly stylised photorealism", Scotia Tower with its mark, new roofs, and the good shared shaders wired in: Film, Lens, Bloom, Bokeh, Far lights, Water on the inlet. Near lamps and windows are brighter against the far town.

- 2026-12-27, Tom: "some garages are on a ledge highabove the slope -- we gotta slope asphalts .. also the houses etc", trees in the yards and the alley, the lamp arm that cut through the transformers, a cleaner Dev sheet with film, medium and tone mapping, and "we'd also wanna have bc place light up". The asphalt, the yards and the houses' terraces meet the floors now; `CANS` keeps transformers off the lamp poles; Dev has 21 groups, with the shared Grade in it.

## Performance and the green sedan, 2026-12-27

- [x] Measure the View, scale resolution in motion, restore stills.
- [x] Open WIP previews in Dev and keep the camera editable.
- [x] Keep 18 parked poses and add a drive down the lane with four tyre contacts and sprung body motion.
- [x] Test the View and document the choices.

WebGPU, 1688 by 1744, Dev, golden hour, spot 0: 247 frames in 8.25 s with Film, median 33 ms, p95 36 ms. The final floor is 1 or native if lower. Forced slow samples took a 1.5 pane to 1; rest restored 1.5. The bench now measures the one drawing loop. The WebGPU driver gave invalid GPU timestamps here. Use the drawn frame intervals.

`?at=6&dev&spot=drive` or `&spot=18`. Play and Park work without moving the camera. WebGPU: 166 frames in 5.8 s on one launch; lower rates under load. WebGL2 reached the stop at 170 m and replayed. The East Van tests pass (106). The sampled tyre tracks agree with rays to within 2 mm.

NEXT: Tom checks the drive and tunes the default camera. The feature branch still needs a push when GitHub is reachable.

View, 2026-12-27. Tom asked for taller deciduous trees, then houses, then more variety among garages. Full source iterations stay beside East Van Vista.blend in the Proton Drive assembly # 1656.
- [x] Yard trees: stimming-86ia. Saved East Van Vista - Trees.blend. Fixed the grade redraw race seen during startup.
- [x] Rework the lane houses. East Van Vista - Houses.blend opens with 20,122 objects, 17 service drops, the packed twig and no external links. Repack the browser scene after the garage pass.
- [x] Vary the garages. East Van Vista - Garages.blend includes the houses and trees. The original master still has its original checksum. Rebuilt from all 11 visibility eyes at 2700 px. Packed 516,656 triangles, 244 paints, 2,099,715 bytes. Original camera, parking spots, road profile and traffic paths compare equal.

WebGPU and WebGL2 Dev previews, plus 375 × 812, 812 × 375 and 1280 × 800 frames. 107 East Van tests passed. The repo suite exits cleanly with existing Sonder todos; shared TypeScript passes, root tsc reports errors in the unrelated untracked system JS builds. GitHub SSH still reports no user for uid 501.

Tom: the foreground trees obscure the coastline and bay. Keep the trees and lower crowns where they cross the water. Check the saved view and the port.

- [x] Lower four trees in the foreground. East Van Vista - Shore.blend in assembly # 1656 has 136 yard trees, 26 above 8 m. Verified all planting sites, parking spots and other scene geometry against Garages. The Port view shows water between the roofs. From the street the roofs still hide part of the bay. 108 East Van tests passed, including the waterfront check. NEXT: Tom reviews the view from his camera.


Tom: move East Van’s attributions off the main screen to the annex.
- [x] Moved the three source links and city notice to the annex. Verified the View in WebGPU, the annex at three widths and 125 East Van and annex tests. NEXT: Tom is looking at low-cost tree assets on Sketchfab.


Tom: investigate whether to put the mountains on cards and where to save frame time.
- [x] Profiled the View in a separate Dev tab with no runtime edits on disk. WebGPU, 1808 × 1720, golden hour, clear, Film on. Median paired differences after warmup, fixed camera and resolution, direct draws with the queue drained per batch. These are throughput measurements, not displayed fps.
- 40 mm, bearing 283, spot 0, eight pairs of six frames: 16+8 to 12+6 inlet fog steps saved 2.85 ms, 8+4 saved 5.63 ms. Omitting the 18,506 high triangles beyond 7.5 km saved 0.16 ms. No consistent saving from hiding the 90,276 distant tree triangles. Skipping the bokeh gather saved 1.02 ms.
- Port at 70 mm, seven pairs of twelve frames: 12+6 saved 3.40 ms, 8+4 saved 7.19 ms. Omitting the same mountains saved 2.22 ms. A card would still have to draw. At 74.5 m down the lane, the existing far compact (1,892 vs 211,894 triangles) saved 0.35 ms in eight paired runs.
- Compared the fog composite after 24 frames of drift, at weather Fog 0 and 0.55. Of 3.11M pixels in the clear Port frame, 3,470 changed by over 5% at 12+6 vs 9,352 at 8+4 (absolute linear luminance change divided by reference luminance + 0.04). Reducing buffer size caused larger errors along edges in the 40 mm view. NEXT: Tom decides on 12+6 during motion, 16+8 at rest. Keep the terrain.


Tom approved the first optimization.
- [x] Automatic inlet fog uses 12+6 while running and 16+8 at rest. The shared Fog API and Dev readouts matched on WebGPU and WebGL2. Verified independent Manual values including a zero tail, unchanged presets, and 133 passing focused tests. NEXT: Tom reviews the moving mist in the View.


Trees, 2026-12-28. Tom supplied realistic_trees_collection.glb and said "Build the trial tree".
- [x] One trial tree: Yard tree.070, 9.6 m, 980 triangles, from the model EZTree0.Large. Saved East Van Vista - Trial tree.blend beside the other iterations; Shore keeps its checksum. Only this plant changed in the packed file, so it was swapped in without new visibility rays: card trees stay out of the cut. WebGPU, 1226 by 1820, Tom's camera, 17 paired batches: 38.0 ms with the tree, 38.2 ms without, 38.2 ms with no yard trees at all.
- [x] Tom judged the trial tree and said "Replace the rest". All 136 yard trees now come from the collection: four shapes (Large, Medium010, Large001, Large009), three levels, the same sites and heights. Yard trees: 56,362 triangles; the scene 511,950. Saved East Van Vista - Yard trees.blend from Shore. The plants were swapped into the packed file without new visibility rays, since card trees stay out of the cut. WebGPU, 772 by 846, paired batches of six frames, trees on against off: Tom's camera, 17 pairs, no measurable cost; the raised Roofs view, 22 pairs, 1.35 ms.
- [ ] Tom looks at the new yard trees in the View.

- [x] Tom: "Redo the far trees". 2,213 leaf, bud and blossom trees of the town are now light card trees (`sprigs.py city`), 46,932 triangles. Saved East Van Vista - City trees.blend.
- [x] Tom: "try something where we move the tall houses to the right of the scene just a couple of slots down". The gabled house went two lots down, to the seventh; the box and the porch house went to the eighth and ninth, because their tops hide the harbour nearer. Low houses stand before them. A full new cut: the eye sees more ground there.
- [ ] Tom judges the open view.

The green sedan and the lights, 2026-12-28. Tom: "the shading on the acura is not entirely correct -- also no ao on the car between teh road? also it is WAY too shiny", "headlights are pale", "the middle lghts -- they are shaking".
- [x] Duller, darker paint; a street in what the car mirrors; the contact patch under the parked car and each tyre; darker tail lamps with a clearer cover; the cabin lining no longer shines at night.
- [x] The far lamps and the rain draw with the still camera. They took the camera that the edge smoothing shifts each frame. Still picture at 22:00, 240 points of light over 24 frames: median movement 0.116 px before and 0.040 px after; the 90th percentile 0.319 and 0.095. No Dev setting changed it.
- [x] The car is now the export of 2026-12-27, with the shared paint and lamps on WebGPU (stimming-avwr; Tom, 2026-12-28: "Yes, do the car").

- [x] The green sedan is the model of 2026-12-28, 15:19 (Tom: "we did more updates to the car model pull in hte latest")
- [ ] Temporary Dev group, Green sedan: trial look (Tom, 2026-12-28: "Can we have a TEMPORARY dev control"). When Tom has picked the values: put them in `greenSedan()`, then remove `CAR_TRIAL`, `TRIAL_ROWS` and `trialLook`
- The whole job for the car as a shared asset is `stimming-4g2k`, on main
