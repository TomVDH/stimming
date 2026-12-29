---
# stimming-w7to
title: 'Tarp wrap: MVP in the Lab'
status: in-progress
type: feature
priority: normal
tags:
    - toy:tarpwrap
created_at: 2026-11-30T04:10:43Z
updated_at: 2026-12-14T20:13:51Z
---


East Van vista: a condo block in scaffold and white tarp, night wind storm. Stack type: Scene (three.js 0.170, WebGLRenderer, plain JS).

- [x] Sim: Verlet tarp pinned at tube ties, wind, gust waves (tarpwrap/sim.js) and a node test
- [x] Page: scene, scaffold grid, tarp material lit from behind by work lamps
- [x] Rain in the lamp light
- [x] Drag sends a gust across the tarp
- [x] Camera as Dev rows under ?dev
- [x] toys.json Lab entry (series eastvan)
- [x] QA in the in-app pane: console, idle sleep, wake, drag and key gusts (hidden pane; stepped by hand)
- [ ] Tom: judge the motion live; reduced motion in a browser setting; phone sizes
- [x] docs/toys/tarpwrap.md
- [x] Lab tile in the menu (Tom: yes by plan approval, 2026-11-29)

## Storm sky (Tom, 2026-11-29: "Stormier sky")

- [x] Sky: a cloud deck and torn scud, city-lit, with clPhase from shared/clouds.js
- [x] Fix: a narrow stage no longer pulls the camera under the road

## Haze (Tom, 2026-11-29: "Yes, add haze")

- [x] Haze: lamp light scattered in the air, one additive pass, smPhase from shared/smoke.js, a Dev row
- [ ] Tom: judge the haze level live (Dev row Haze)

## Far skyline (Tom, 2026-11-29: "faraway layers of skyscrapers under construction")

- [x] Three far rows of towers in the sky shader: open frames, wrapped floors, work lamps, cranes with red lamps
- [ ] Tom: judge the skyline live

- [x] Crane swing (Tom, 2026-11-29: "Slow crane swing"): each jib trails downwind and slews slowly

- [x] Wider crane swing (Tom, 2026-11-29: "Wider swing"): about twice the arc; a jib can pass end-on

- [x] Fix (Tom, 2026-11-29: "a half transparent box is on the front face"): work-lamp haze stops at the face plane beside and over the block too
- [ ] Tom: confirm the box is gone
- [x] Side of the building (Tom, 2026-11-29: "Yes, build side"): painted side wall, balconies, downpipe; roof lowered to the tarp's top; open scaffold return with braces
- [ ] Tom: judge the side live

- [x] Default camera moved left to show the side (Tom, 2026-11-29: "Yes, move camera"); the street lamp moved to stay out of frame

## Crane shot (Tom, 2026-11-29: "a crane rise on the camera POV as well for the faraway skyline")

- [x] The camera rises 5.5 m on a slow loop; the far skyline stands over the roof at the top; a Dev row sets the height
- [ ] Tom: judge the crane move live (speed, height, the loop)

## 3D city (Tom, 2026-11-29: "massive and ominous looking skyline -- 3d buildings pls -- layers in between")

- [x] city.js: real instanced boxes in four layers (streets, towers, downtown, giants); replaces the flat skyline in the sky shader
- [x] Cranes keep the wide slow swing, now in 3D
- [ ] Tom: judge the city live (scale, haze between layers, the giants)
- [ ] Open: baked cards from higher-detail renders for the far layers, if the boxes are not enough

- [x] City pushed far back, scaled up to loom, tallest right of centre (Tom, 2026-11-29: "far farther in the distance -- looming -- a little assymetrical")
- [x] Dev camera limits raised: height, look-at height and crane rise to 150 m, distance to 120 m (Tom: "move the camera higher too")
- [ ] Open: rain and the road are built for a low camera; a high camera shows their limits

- [x] Dev rows for every live setting: camera, storm, block, sky, city, post (Tom, 2026-11-29: "dev mode control for all things relevant")
## Skyline restart (Tom, 2026-11-29: "redo the skyline and start anew and first get a couple of procedurals done ... refine the style of the cranes"; "Yes, bench first")

- [x] Bench page tarpwrap/lab.html
- [x] Procedural 1: tower crane (lattice mast, climbing frame, truss jib, counter-jib and weights, tower head and tie bars, cab, trolley and hook, lamps)
- [x] Tom: the crane passes (2026-11-29: "Pass, build tower")
- [x] Procedural 2: a tower under construction (curtain wall with lit bays, glazing front, open frame, wrapped floors, climbing screens, core with jump form and starter bars, hoist, tied crane, site fence and cabins)
- [x] Tom: the tower passes (2026-11-29: "Pass, build giant")
- [x] Procedural 3: a giant (closed shaft to 800 m with megabraces and corner megacolumns, six crane decks, four lattice legs with tie beams, an open megaframe to 1,200 m, a leading core with a jump form, hoists, 16 cranes, red lamp strings); the bench shows it beside the 151 m tower
- [ ] Tom: verdict on the giant
- [ ] Compose the far skyline from the passed models; choose live geometry or baked cards
- [ ] Open question to Tom: the yellow glow, fix or keep

- [x] Bug: the bench started one more frame loop on every orbit frame, so frame rate fell while the camera turned (Tom, 2026-11-29: "fps drops when swiveling camera around")

- [x] Tower generator with five variants: slab, stepped, needle, early, glazed (Tom, 2026-11-29: "several procedural variants of the tower -- and mid-rises")
- [x] Mid-rises: frame, scaffold, steel, lived-in
- [x] Bench: a Variant row
- [ ] Tom: verdict on the variants and the mid-rises

- [x] Cranes 0 to 3 on towers and mid-rises; a Cranes row on the bench (Tom, 2026-11-29: "0 or max 3 cranes -- more models")
- [x] More models: a luffing crane, tall and short cranes; towers tapered, core first, twin, finished; mid-rises car park, precast
- [x] Three more giants: gate, bundle, ziggurat (Tom, 2026-11-29: "we want 3 more giants")
- [ ] Tom: verdict on the new models

## Model set (Tom, 2026-11-29: "All of them are somehow under construction -- we want 15 different models per category -- and come up with a total of 6 categories")

- [x] Bench: six kinds (Cranes, Towers, Mid-rises, Giants, Low-rises, Works), each with its count
- [x] Towers: 15 of 15 (Finished became Fit-out; new: megatall, diagrid, overhang, stalled, trio, re-clad)
- [x] Cranes: 15 of 15 (rigs.js: flat-top, climbing, hammerhead, derrick, crawler, mobile, gantry, piling rig, concrete pump, hoist mast, dismantling; Hammerhead took Twin-jib's place)
- [ ] Tom: verdict on the cranes
- [ ] Mid-rises: 6 of 15 (Lived-in needs a construction state)
- [ ] Giants: 4 of 15
- [ ] Low-rises: 0 of 15
- [ ] Works: 0 of 15
- [x] Tom: yes on the model list (2026-11-29: "Yes, build the list"); one kind a turn

## Split (Tom, 2026-11-29: "stream off the geometry making (cityscape etc) to a subsession -- and keep this chat focused on the tarp wrap shader and look -- from up close -- and LOD for distant -- or potentially HUGE facades of buildings covered")

- [x] Session tarpwrap-city owns models.js, rigs.js, lab.html, city.js: the model set (mid-rises, giants, low-rises, works still to reach 15) and the new skyline
- [x] Huge facades, first pass (Tom, 2026-11-29: "Huge facades"): facade.js, a shader-only tarp on a 92 by 236 m tower behind the block; the hero's gusts carry on to it
- [ ] Tom: judge the huge facade live (the bay grid still reads a little regular)
- [ ] The tarp close up (shader, cloth detail)
- [ ] The same shader as the distant LOD for wrapped buildings in the far city

- [x] Banner (Tom, 2026-11-30: "a HUGE TARP WRAP (with an evil corporate logo on it) -- the panels would be much larger -- and not always necessarily backlit"): the tower's front face is a front-lit printed scrim in great panels, with a wordless mark; the side face keeps the site sheeting
- [ ] Tom: verdict on the banner and the mark

- [x] The mark is dull grey paint, capped so it never blooms; floods at half (Tom, 2026-11-30: "make the white logo not glow maybe -- little less gaudy")

- [x] Mouse camera (Tom, 2026-11-30: "allow mouse drag controls instead of the automatic rise -- pls dont lock camera focus on the building"): drag off the tarp looks around, Shift drag moves, double click resets; the crane rise defaults to 0; a drag on the tarp still sends a gust
- [x] Time of day test bed, step 1 on bean stimming-zpn8 (Tom, 2026-11-30: "make this one the test bed where we finally clean up our time of day module across apps -- full Rayleigh scattering atmosphere, sun moon position, moon also has its periods"): findings given; awaits Tom's yes before any change in shared/

- [x] Star Chart's grain as a post pass, with a Dev row (Tom, 2026-11-30: "can we get star chart grain on here")
- [x] Dev frame rate: Auto, 24, 30, Unlimited (Tom: "dev mode to do 24 fps 30 fps or unlimited")
- [x] Seven kinds of precipitation on a Dev row (Tom: "diff precipitation types as well")
- [x] Bug: the slow-frame watch counted the 30 fps ambient hold as a slow device and dropped the quality rung

- [x] Time of day wired in (stimming-zpn8 step 3): hour and day rows drive the sun, moon, sky, fog and lamps (Tom, 2026-11-30: "Yes, wire it in")
- [ ] Tom: judge day, dusk and moonlit night live

- [x] Dev rows in nine groups: Time, Sky, Weather, Block lights, Wrapped tower, Far city, Camera, Crane shot, Picture (Tom, 2026-11-30: "logically group the dev settings")
- [x] Twilight fix and Windows shader hardening (see stimming-zpn8)

- [x] Camera rails (Tom to the far-city session, 2026-11-30: "the camera controls of the main tarp wrap are kind of rough -- pls allow for smooth vertical and yaw rails from the start so we can test"): a drag off the tarp turns (across) and raises to 220 m (down), both eased; W S A D ride the rails; Shift drag tilts and slides

## State at wrap (2026-11-30)

Tom, 2026-11-30, to the far-city session: "we need to wrap up the scene for now -- this is for now a shader expansion test bed before we expand further".

Tarp wrap is a Lab toy and a shader test bed. It is not signed off. Nothing here is a finished look.

What the scene has, all pushed to main:
- The hero block: a Verlet tarp on a scaffold grid, lit from behind by work lamps; a drag on the tarp sends a gust (tarpwrap/sim.js, main.js). A painted side wall with balconies and a scaffold return (wall.js).
- Weather: seven kinds of precipitation on shared/precipfield.js, a storm cloud deck, haze in the lamp light, Star Chart's grain.
- A huge wrapped tower with no cloth sim: site sheeting on its side, a banner with a wordless mark on its front (facade.js).
- Time of day from shared/sunmoon.js and shared/atmosphere.js (bean stimming-zpn8): hour and day rows drive the sun, moon, sky, lights, fog and lamp level.
- Camera: eased turn and height rails by drag and W S A D; an optional crane shot.
- Dev rows in nine groups under ?dev; a staged, pruned, split shader load for the Windows compiler.
- The far city and the model bench belong to bean stimming-wcjr (session tarpwrap-city). Tom has not accepted the new skyline.

Not checked by anyone:
- Any motion on a visible display: the pane was hidden and throttled for the whole build. Every check was a still or a scripted step.
- A Windows machine. Reduced motion with the browser setting. Phone sizes. Real frame rate.

Known weak points:
- The huge tower's scaffold bays still read as an even grid.
- Default night is less orange than the look Tom approved, since moonlight now mixes in.
- No stars; no real-clock mode; the far city takes only the fill light from the time of day.
- The rain volume stays near the block; a high camera shows its edge.
- The tarp up close (weave, grommets, seams, finer folds) is not started.
- Favicon and share card are missing (their tools need Playwright).

NEXT, when Tom picks the scene up again: judge it live on a visible display, on Windows too; then choose between the tarp close-up, stars and a real clock for the time-of-day test bed, or moving daytime.js onto the new modules (stimming-zpn8 step 4).

## After the wrap: neighbours (Tom to the far-city session, 2026-11-30: "a couple of buildings the detail level of the buildings up front to accompany the street so we can do an epic and cinematic pan up"; "buildings the SAME fidelity as the very first building this ALL started with")

- [x] block.js: three neighbours on the hero's street at the hero's fidelity (walls, tubes, decks, lamps, a tarp on the hero's shader), 20, 32 and 26 m to the tarp top
- [x] wall.js takes floors, depth, seed and a facing side; the hero's wall is unchanged
- [x] The rain box is wider and taller; the huge tower's sky-lit sheet is dimmer (it showed as a flat pale slab)
- [ ] Tom: judge the street and a pan up live; the far-city session was asked to clear its three bench models from the same street

- [x] The street arranged (Tom, 2026-11-30: "lets get the street arranged a little"): street.js with sidewalks, kerbs, road lines, five power poles with wires, two sodium lamps with pools; the main street light is now a real fixture at x -23
- [ ] Tom: judge the street live; the far-city session has the other half of the ask ("take out the intermediaries in the city -- and just have a distant skyline")

- [x] A new mark on the banner: a ring of nine teeth round a void, with a plumb line (Tom to the far-city session, 2026-11-30: "we want a new logo for the big banner")
- [x] The banner billows as real geometry, slow and heavy (Tom: "refine the banner more have it sway in the wind -- its massive and heavy")
- [x] The two right-hand neighbours are out; the left one stays (Tom, 2026-11-30: "drop the buildings right behind the main building up front"; "Right neighbours")

## Opening shot and Dev-only camera (2026-11-30)

Tom: 'a wider camera initial show of the initial building, with a little bit of the skyline in the top right', 'disable all camera controls unless in dev mode'.

- [x] Opening shot: CAM x -15, y 1.7, z 19.5, look 0.7 / 7.2, lens 42.
- [x] Drag look, Shift drag, W S A D and double click work only with ?dev.
- [x] Stored camera rows apply only with ?dev.
- Not judged in motion; a stored Crane rise still rides for a player who has one.

## Slate (2026-11-30)

- [x] Tom: 'push to lab slate'. toys.json: slate true.

## Vistas and a rain control (2026-11-30)

Tom: 'change class to vista', 'have a user control for precipitation -- the default setting is quite heavy'.

- [x] toys.json: series vistas (was eastvan). My reading of 'class'.
- [x] Settings row Precipitation: None, Light 0.3, Steady 0.55 (default), Heavy 1.
- Checked as stills and by the row's buttons; not judged in motion.

## Banner sigil: a plain Z (2026-11-30)

- [x] Tom, said to the far-city session: 'the evil sigil on the massive tarp is just a simple Z'. Read as a spec, because the banner showed the ring of teeth. facade.js logo() draws one heavy Z; the bars below stay.

- [x] Tom, to the far-city session: 'make it a sigil Z'. logo() now draws a blade-cut Z that breaks a ring, with a red stroke. One still checked.

## Icon round 1 and names (2026-11-30)

Tom: 'do we have some other names for this toy we can come up with -- lets try and redo the icon'.

- [x] icons/spike-tarpwrap-1.html: Current, A (shaded object), D (isometric block); both react to the pointer as a gust. Emblems in icons/spike/emblems/. Sheet GALLERY entry.
- [x] Tom picked A (2026-11-30: 'A'). The Lab tile draws A live; icons/picks.json holds the pick.
- [ ] Favicon PNG and shared/tiles copy: the tools need Playwright, which this chat may not run. Emblem: not set.
- [ ] Tom picks a name; names proposed in the chat.

## Name: Leaky condo (2026-11-30)

- [x] Tom: 'Leaky condo'. Display name Leaky condo, Dutch Lekke flat. The id and folder stay tarpwrap.
- Note: the toys.json and menu lines of the rename went out in another chat's commit e61879af, which took the whole files.

## Emblem and a still shot (2026-11-30)

- [x] Tom: 'cant see logo or intro logo yet'. shared/emblems/tarpwrap.svg from icon A's emblem; toys.json emblem set. The dial menu and the intro both draw it.
- [x] Tom: 'no automatic crane movement either -- static shot'. The crane rides only with ?dev.

## Alpha (2026-11-30)

- [x] Tom (via the archive chat): 'leaky condo as an alpha'. toys.json stage alpha; the Lab tile carries the Alpha tag. It stays in the Lab, with no number.

## Live judging pass (2026-12-06)

Tom saw the scene in motion for the first time (plain URL, full motion).

- [x] Opening shot: Tom, 2026-12-06: "Needs changes"; "the street in front can be redone -- perhaps to the right of the main building in front is a construction lot -- need to more smartly fill up the initial scene"
- [x] Lot design: docs/plans/tarpwrap-lot.md; Tom: "Low lot", "New, full fidelity", "Yes, build it"
- [x] Lot built: tarpwrap/lot.js (fence, gate, formwork, rebar cages, two cabins, stair, excavator, flood tower, glow pools); wired in main.js
- [x] Tom judged the lot live: "Looks good" (2026-12-06)
- [x] Street dressing, its own change (parked cars, cones, puddles): Tom on the street, 2026-12-06: "Too empty" (fill it; do not rebuild it). Parked cars done on stimming-zkn9 ("Looks good"); puddles done on stimming-tmmp ("Looks good"); cones done on stimming-323z ("Looks good").
- [x] Then (Tom): "go back into the procedural buildigns part of this place -- and we need to make those into shared modules as well". Done on stimming-fhuv: shared/megacity/near/, the bench at citylab/ with a Near kind (Tom, 2026-12-06: "Looks good").
