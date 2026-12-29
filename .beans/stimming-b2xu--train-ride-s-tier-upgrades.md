---
# stimming-b2xu
title: 'Train Ride: S tier upgrades'
status: in-progress
type: task
priority: normal
tags:
    - toy:trainride
created_at: 2026-11-29T05:22:20Z
updated_at: 2026-12-14T20:11:29Z
---


Train Ride is an S-tier toy (Tom, 2026-11-28): up to 10 MB.

## Checklist

- [x] Measure what ships; write the S tier in docs/toys/trainride.md
- [ ] Report the state and S-tier options to Tom; Tom picks
- [ ] Build Tom's pick, one visual change at a time, judged live

## State, 2026-11-28

Live on port 8000: intro ends about 15 s after open, no console errors. Night view shows lit block buildings, dark round trees, the moon and clouds. The toy has a lake, boats, masts, roofs, tunnels and bridges in code; no people on platforms.

## Far-building cards, measured 2026-11-28

Houses: 12,951 from OSM, placed on the GPU each frame, frustum-culled, up to 6 km out. Each is 20 triangles (box, roof, gables). At Zürich Enge, noon, 1866x1392: 3,019 drawn; a frame takes about 10.4 ms at best, 9.3 ms with the houses skipped. Pane hidden, so the numbers are rough. Past the houses, the land shader paints far towns as a roof tint.

## Frame profile, 2026-11-28

GPU timer query around one forced frame, median of 25, Zürich Enge, noon, 1866x1392, pane hidden. Frame: 18 ms.

| Part | Cost |
|---|---|
| All scene draws | about 6 ms (land 1.6, glass composite 2.4, placers 0.8, houses 0.6, trees 0.2) |
| 18 clears, four on full-size 4x MSAA targets | about 5.5 ms |
| Four MSAA resolves, colour and depth | about 6 ms |

Resolves 3 and 4 and clears 15 and 16 come from post passes that write into the composer's MSAA ping-pong targets. A full-screen pass gains nothing from MSAA. Simulated: dropping those two resolves and the depth resolve takes the frame to 15 ms.

## Fix 1, 2026-11-28 (Tom: yes)

The scene pass renders into its own 4x MSAA target; the composer's ping-pong targets are plain. Both MSAA targets resolve colour only. Per frame: 2 resolves, was 4 with depth; 2 MSAA clears, was 4. Same view: 18 ms to about 13.6 ms per 2.6 Mpx (15.8 ms at 3.0 Mpx). Clean console. Tom judges the look live.

Tom, 2026-11-28, on fix 1: "Looks the same".

## Fix 2 trial, 2026-11-28

Outside view MSAA samples, set by the new QA flag ?aa=. Same view, 2.6 Mpx, median of 40 frames: 4 samples 13.4 ms; 2 samples 11.9 ms; 0 samples 11.0 ms. Tom judges the edges live.

Tom, 2026-11-28: "2 samples". Default: 2 samples at a pixel ratio of 1.5 and up; 4 below.

## Trees, change 1: ragged crowns (Tom: yes, 2026-11-28)

Broadleaf crowns and shrubs get leaf cards: 16 per blob, turned to the eye, cut to a clump of five discs with a noisy rim. Cards shrink away past 120 m. Local seed, so the shared rnd() and the houses do not change. Clean console. Tom judges live.

Queued next (Tom, 2026-11-28): the inner metal rim of the window takes brushed-metal reflections.

Tom, 2026-11-28, on the ragged crowns: "Keep them".

## Brushed-metal rim (Tom, 2026-11-28)

The frame's reflection now smears across the grooves, as brushed metal does; it smeared along them before. Spread 0.42 rad across, 0.06 of that along; 12 taps, was 8. Grooves now run with the depth of the face, so they show; they fade where finer than a pixel. Clean console. Tom judges live.

Tom: "more roughness". Frame roughness 0.32 to 0.46; smear across 0.42 to 0.7 rad; along 0.06 to 0.1 of that.

Tom, 2026-11-28, on the brushed rim: "Keep it".

## Trees, change 2: crown light (Tom: yes, 2026-11-28)

Broadleaf crowns and shrubs: leaves deep in the crown lose sky light (ao down to 0.4); by day the crown's far side from the sun drops to half, the sunward edge keeps full light. Spruce unchanged. Clean console. Tom judges live.

Tom, 2026-11-28, on the crown light: "Keep it".

## Trees, change 3: four broadleaf forms (Tom: yes, 2026-11-28)

One mesh, four forms by a hash of the place: common 55 %, wide 15 % (1.3 across, 0.9 up), poplar 15 % (0.42 across, 1.65 up), birch 15 % (0.72 across, 1.15 up; light yellow leaves, pale trunk with dark marks). Poplar leaves a little darker and bluer. The crown stretches from 3 m up, so trunks keep their height. Shrubs and spruce unchanged. Clean console.

Tom, 2026-11-28, on the four forms: "Keep them".

## Trees, change 4: spruce branches (Tom: yes, 2026-11-29)

Spruce: seven tiers, was four smooth cones. Each tier is a skirt of seven branches from its apex, tips drooping, notches between, closed below by an inset fan; each tier turns 0.9 rad from the last. A small tip cone on top. Same height and width as before. Clean console.

Tom, 2026-11-29, on the spruce branches: "Keep them". Tree work done: ragged crowns, crown light, four forms, spruce branches.

## Tom's asks, 2026-11-29

- [x] Start in the tunnel right after Zurich HB: the ride starts at 27 m/s, 60 m into the tunnel before Zurich Enge, and holds still until the intro clears. ?x= still starts standing.
- [x] Strange hatching on the Lake Zurich banks (Tom: keep it, 2026-11-29)
- [x] An authentic train horn, for example right before a train passes
- [x] Redo the train on the other track (S-Bahn double-decker)
- [x] Buildings: balconies (Tom: keep them, 2026-11-29)

### Hatching hunt, 2026-11-29 (open)

At x=14200 the bank between the line and Lake Zurich shows dark patches with stair-stepped edges, the same at noon and in the afternoon. Ruled out, each by a probe: the aerial photo (?noaerial), the woods paint on the ground, the vineyard parcels, the terrain sun shadow (cubic march), the near embankment mesh. ?nowoods hides them, as trees then cover the bank. Waiting on Tom to point at the spot he means.

## Other-track train, change 1: S-Bahn double-decker (Tom, 2026-11-29)

The shared train side becomes a double-deck commuter train: eaves at 4.6 m over the rails, was 4.05; two window rows; white paint, a dark band along each deck's windows, red doors, a grey band under the roof. Roof gear and the saloon march follow the new height; each deck has its own ceiling, floor and seats. The quads grow to 6.2 m. The trains standing at Zurich HB share the look. No logos. Clean console.

Tom, 2026-11-29, on the double-decker: "Keep it".

### Horn search, 2026-11-29

- Freesound 20065 "Trainwhistle SBB Re 420" (CC0): Tom: "that's not a modern train horn". Dropped; nothing added to the repo.
- No modern Swiss horn under a free licence on Freesound, Wikimedia Commons or Pixabay. Nearest: Commons "Makrofon DB Baureihe 628.ogg" (German DMU, CC BY-SA 3.0).
- Skipped: the Commons clip of the Chur horns, a memorial for fire victims.

## The horn (Tom picked the German Makrofon, 2026-11-29)

trainride/sound/horn.mp3 (40 KB): the outside blast of Commons "Makrofon DB Baureihe 628.ogg" (© MdE, CC BY-SA 3.0), cut to 3.3 s, mono. The oncoming train's driver sounds it on every pass, timed to end 0.4 s before the fronts meet; Doppler from both speeds (about 1.18 at cruise); it swells as it nears; a 3.2 kHz low-pass for our pane. Dev mixer: a Horn level and a play button. Credited in CREDITS.md and credits/index.html. Plays only with sound on. Clean console; Tom listens.

Tom, 2026-11-29, on the horn: "Keep it".

### Hatching found and fixed (Tom: near bank, 2026-11-29)

Cause: the near-shore blend in landO. Within 14 m of the lake outline it raises low ground to a floor at lake level; at 14 m it stopped dead. Where the 2 m height map lies below that floor, the cut left walls, stepped on the coarse shore map's cells: dark stair blocks in the bank's normals. Fix: the floor fades out from 14 to 30 m. Checked at x=14200 (bank smooth, no blocks or walls) and x=25000 (lake edge as before). Clean console. Tom judges live.

## Double-decker polish 1: the glass (2026-11-29)

From a close look (?x=470&fov=22): each window showed a hard, bright sky block over flat beige. Now: the saloon is dimmer by day (wall 0.32 of its lamp light, was 0.6); the far windows have soft edges (two panes) and show land low, sky high, at half strength; the seat backs have rounded tops in blue-grey cloth. Clean render; Tom judges.

Tom, 2026-11-29, on the glass: "Keep it".

## Double-decker polish 2: end windows (2026-11-29)

Each car end over its bogie gets one mid-level window, 1.1 by 0.84 m, centred 1.45 m from the end, between the end and the door, with its gasket. Clean render at ?x=300; Tom judges.

Tom: keep them (2026-11-29).

## Buildings 1: chalet balconies (2026-11-29)

Four chalets in five with two floors (timber upper floor, eaves at 4.6 m or more) carry one balcony on the wall nearest the line, eaves side or gable end. A wooden slab 1.2 m deep with its top 2.7 m up, as long as the wall less 1.2 m, capped at 12 m; a 1 m railing of upright boards, 0.12 m wide with 0.05 m gaps, between a bottom and a top rail, on the front and both ends. The gaps close with distance. The wall darkens under the slab and where the deck meets it. Plaster houses, barns, blocks and churches get none. Clean console at x=8292 (Kilchberg); Tom judges.

Tom: keep them (2026-11-29).

## Buildings 2: chimneys (2026-11-29)

Houses and pitched-roof city blocks carry one chimney (85 in 100); barns, churches, towers and flat roofs none. It stands on one slope, 0.16 of the width off the ridge, toward the middle of the ridge; its foot sinks into the roof, its top clears the ridge by 0.3 to 0.7 m. A house stack is 0.7 m square, a block's 0.9 m. Grey render, sooted toward the top, under a dark cap 0.08 m thick. First try was 0.55 m and taller: it read as a pipe, so it is stockier now. Clean console at x=8292 (Kilchberg); Tom judges.

Tom: keep them (2026-11-29).

## Buildings 3: gable beams (2026-11-29)

Gable roofs on houses and barns show five purlin ends under the end eaves: one at the ridge, two midway down, two near the walls. Each purlin is one box through the house, its top just under the slope, so only the ends show past the gable wall. House purlins 0.2 by 0.26 m, barn 0.26 by 0.34 m. Dark aged timber; the cut end is darker still, the underside in shade. Hips, tents, blocks and churches get none. Hidden past 400 m. Clean console at x=8292 (Kilchberg); Tom judges.

## Tom's roadmap, 2026-11-29

Close out the outside geometry as far as possible, then the inside.

- [x] Roads (fix, asphalt, posts and barriers; markings and town kerbs left open)
- [x] Cars and vehicles, boats included (car shapes, boat hulls; more vehicle kinds left open)
- [x] Faraway reflections (the far lights and their lake streaks; Tom: keep it, 2026-11-29)
- [x] Final pass: the window (rebuilt frame, sun on dirty glass, the opening hopper; glass by day, morning fog and the roller blind left open)
- [x] Final pass: the train interior (panel seams, a coat hook, the seat-number plate; the hammer pulled; the table, the blind and a richer reflection left open)
- [ ] Final pass: the soundscape; Tom (2026-11-29): "we need to redo the sound more"
- [x] Faraway haze (Tom, 2026-11-29): a valley layer by day; Tom: keep it
- [ ] Take in the shared shader modules once they are upgraded, for fidelity (Tom, 2026-11-29; the upgrade is its own work in shared/)
- [ ] The roofs of the procedural buildings still look off; good enough for now (Tom, 2026-11-29)

Tom, on the beams: "they look weird dude". They showed as bright tan chips on the roof edge: the sun lit them, the roof did not shade them. Now they take the roof's shade (alb x 0.4, as the eaves' underside) and read as dark beam ends. Tom judges again.

Tom: pull them (2026-11-29). The beams are out; the file matches 2f7df63e.

## Roads 1: mapped roads show again (2026-11-29)

Near the line the cars drove on grass: the land bake painted the mapped roads, then the aerial photo painted over them. The road paint now goes on after the photo. At x=6250 (Wollishofen) the shore road shows as grey asphalt with pale verges, its car on it. Clean console; Tom judges.

Tom: keep it (2026-11-29). The gable beams are pulled (Tom, 2026-11-29).

## Roads 2: asphalt surface (2026-11-29)

Within 400 m of the eye the mapped roads get, per pixel: a soft mottle (2 m scale) and a fine grain near the eye; saw-cut patches in one 9 by 4 m cell in seven, fresh and dark or old and pale; worn wheel paths 0.9 m and 2.6 m in from each edge, 18 % darker. Each layer fades before a pixel can span it. A first try mottled at 0.6 m and read as hard horizontal stripes at a glancing view; the mottle is wider and softer now. Clean console at x=6250; Tom judges.

Tom: keep it (2026-11-29).

## Roads 3: marker posts and crash barriers (2026-11-29)

From the car-path runs: a white marker post every 48 m on both sides of class 1 to 3 roads, out of town, 0.9 m past the painted edge, 1 m tall with a black band and an amber reflector on its road side. Along the motorway (long class 0 runs), a galvanised W-beam barrier on both sides of each carriageway: 4 m sections, the rail 0.6 m up on a post and spacer, every rail vertex on the ground below it. The GPU placer finds each edge from the road map in two steps, and drops any item on another road, at a station, in a yard or in water. Clean console at x=6250 (posts) and x=54740 near Bilten (barriers); Tom judges.

Tom: keep them (2026-11-29).

## Vehicles 1: car shapes (2026-11-29)

The two-box cars become five side profiles pushed out to width with soft edges: hatchback, saloon, estate, SUV and van (one in eight, as before). Four wheels, 0.64 m, dark tyres round grey rims. Glass above each form's belt line but not the roof, split by the middle pillar; a van has glass only in its cab. Dark bumpers, sills and wheel arches; pale lamps at the nose, red at the tail. The paint and glass throw back the sky, most at a glancing view, and the paint takes a small sun glint. Same six paints. Night lights unchanged. Clean console near Bilten (x=54740), where the motorway carries most cars; Tom judges.

Tom: keep them (2026-11-29).

## Vehicles 2: boat hulls (2026-11-29)

The box hulls become shaped hulls: 22 stations from stern to bow, each a section from deck edge to chine to a flat bottom, with sheer toward the bow. Steamer: pointed bow, round stern, a half-round paddle box each side, timber deck, dark rubbing strake. Sail boat: fine bow, transom, white deck, a low white cabin top. Car ferry: blunt at both ends, grey steel deck, strake. Cabins, funnel, sails, cars and wakes unchanged. A first try left the sharp bow with zero-width faces; their missing normals bloomed into black squares. The bow keeps 3 cm now. Clean console at x=23377 (sail boat close by) and x=66241 (a steamer on the Walensee); Tom judges.

Tom: keep them (2026-11-29).

## Far lights 1: streaks on the lake (2026-11-29)

Tom, on faraway reflections: "lights need to be done better yet cheaply". Before: the far shore's lights showed on the water only as a few broad pale bars, one per main town (a loop over the town glints in every water pixel). Now three town lights in five within 400 m of a shore lay their own thin streak: one instanced strip each, on the water from the point under its mirror image toward the eye. 1.5 to 3 px wide, 15 to 135 px long, longer on a breezy night; brightest a little below the image, fading toward the eye in screen terms; drifting flecks from the ripples. Near banks and trees cover them. The broad bars and their loop are gone; the moon's path stays. Bugs met on the way: the strips first hung down in view space, where nearer water hid them and their winding culled them. Cost lost in the bench noise (under 1 ms). Clean console at x=14420 (Oberrieden), night; Tom judges.

Tom: "they need to be washed horizontally -- its way toooooo clear -- especially lumped together ones -- we can have some smaller individual dots here and there".

Far lights 1b: three lights in five lay a soft wash, 12 to 24 px wide (narrower on calm water), broken by drifting level bars, its start staggered so a lamp row has no hard top. Each light is dimmed by its crowd (the lights within some 150 m, counted once on load): one in a crowd of 60 lays a seventh of a lone light's line, so a town reads as a soft glow. One light in five is a small 2 px glint somewhere down its path, coming and going slowly. Clean console at x=14420 by night; Tom judges.

Tom, 2026-11-29: Walensee reflections "looking decent so far"; commit. (Two unasked filters, no lines from lights high on a slope or hidden by ground, were tried and taken out.)

## Far lights 2: a brightness mix (2026-11-29)

The far-shore lights were an even grey speckle. Now each light takes a strength from a hash: most are dim windows (0.45), one in six burns bright as a street lamp (up to 2.45); a dim light is a finer speck (down to 1.5 px, was 2.5), a bright one a little larger. Each lake streak keeps its own light's strength. A streak fragment that falls on land drops out, so a low bank no longer carries lines. Clean console at x=14420 by night; Tom judges.

Tom: keep it (2026-11-29).

## Window 1: sun on dirty glass (2026-11-29)

When the sun stands on our side, the dirt on the pane lights up by forward scatter: a wide glow round the sun's direction and a bright core close to it. Dust everywhere a little, then the smudges, the dried rain tracks and any drops and runs. The sun's strength through the window (post shadows, drifting cloud) gates it, and the lit veil lowers the view's contrast near the sun. By night and with the sun behind, nothing changes. Clean console at x=14420 in the morning; Tom judges.

Tom: "bit more random smudges". The sunlit dirt now leads with random smudges: ovals on two grids (palm size and fingertip size), about half the cells hold one, each of its own size, stretch, angle and strength, with a ragged fbm edge. The regular dried rain tracks drop to half weight. Clean console at x=14420 in the morning; Tom judges.

Tom: "sure" (keep, 2026-11-29).

## Sound 1: shut carriage, open door (2026-11-29)

Tom: "standard train background is quieter and more muffled -- when the door opens we hear the fuller more wider stage". Door shut (most of the ride): the bus sits 30 % lower and its low-pass drops to 1.8 kHz (was 3 kHz), centred and narrow. Door open: full level plus 25 %, the low-pass opens to 16 kHz, and the stage spreads wide: the clips are mono, so a 15 ms copy above 300 Hz is added to the left and taken from the right, the bass staying centred. The door still opens at speed, away from stops, every 50 to 140 s for 3.5 to 8 s; the dev mixer's Door open/shut button toggles it by hand. Clean console; Tom judges by ear.

Tom: keep it (2026-11-29).

Tom, mid-turn: "If we express through a station that's played too". Our own driver now sounds the horn some 4 s before a station the train runs through without stopping (express, or a halt it skips), once per station, above 12 m/s. It comes from our cab ahead: no Doppler, a steady level a little under the oncoming horn's peak, duller through the carriage (low-pass 2.4 kHz), and it passes the door muffle like the rest of the ride. Clean console; Tom judges by ear.

Tom: keep it (2026-11-29).

## Window 2: hopper, step 1: the cross bar redone (2026-11-29)

Tom: "Let's redo the cross bar on the window -- lets add a hinge to open up the window who get ithe sound to respond". Plan in three steps: the cross bar with hinges; the hopper tilts open; the sound opens up with it.

Step 1: the cross bar is a deeper transom (half depth 0.015 view units, was 0.0095) with the hopper's sash resting on it; a dark seam a little above its middle splits the two. Two hinge barrels on the seam at 70 % of the half width, each three knuckles on one pin, shaded as cylinders with a glint along the top and dark joins. A latch on the hopper's top rail, in the middle: a satin plate with a dark finger slot. Not yet seen: the pane was hidden; Tom judges.

Tom, on step 1: "let's redo better window altogether -- also if there's a hinge then it should be visible inside too -- currently looks like all is stuck on outer edge of glass".

Window rebuilt as a frame with depth. The lining runs from the wall face to the frame's face, 70 % of the reveal's depth back. There the frame's brushed ring faces the cabin, 0.04 view units wide; its inner side runs on to the glass, which now sits inside the ring's inner edge. The cross bar's face stands flush with the ring; between its face and the glass, its top or bottom face shows as the head moves. The hinges sit on the cross bar's cabin face; the latch on the ring's top, in the middle. The hopper now takes the top fifth of the glass (it was a sliver above a bar three quarters up). Lining, seal, sill, scratches, rain and fog unchanged. Clean console at x=14420; Tom judges.

Bug, 2026-11-29: Tom: "toggling sound seems to crash the tab". The own-horn code (c445fe45) read TILE, which lives only in the scene's build scope; with sound on above 12 m/s the sound loop threw every frame and the ride stopped. It reads S.length now. Checked: sound on at speed, no errors; toggling on and off clean.

Tom: "Keep it, open it" (the frame, 2026-11-29).

## Window 2: the hopper opens (2026-11-29)

The hopper is hung on the cross bar; open, its top tips 15 degrees in toward the cabin, eased over about a third of a second (at once with reduced motion). Each ray meets the tipped pane in its own plane: the glass there shows the view with the rain, fog and smudges on the pane, and its mirrored cabin tilts with it. Over the pane's top edge the view comes in unglazed, a dark rebate line along the frame's top. A slim satin sash rail rings the hopper's glass, shut or open; tipped, its top rail catches light from above. A click on the top pane (hopper, cross bar or latch) opens or shuts it; elsewhere a click still leans to the glass. O does the same; the bar's keys and How to play list it. Sound: the open hopper lets the ride in as the open door does (no muffle, louder, wide). Clean console; Tom judges.

Tom, 2026-11-29, with a close-up leaned to the glass in rain: "window is completely fucked". The opening hopper is pulled back out (patch kept in the scratchpad: hopper-open.patch). Seen close up: the cross bar's underside renders as a large dark slab; the hinges are flat tiles that hang past the bar; the tipped sash's side rail draws a long diagonal. The frame as committed (de3eb078) reads clean at normal distance; the close-up faults belong to it. Waiting on Tom: fix the frame, or go back to the window as it was this morning.

Tom: "Fix this one". Close-up fixes to the committed frame (checked leaned to the glass in rain, and from the seat):
- The cross bar's top and bottom faces are satin metal now: each mirrors, softly, what it looks at (the sky above, the land below, from the blurred view), its rounded front edge catches the cabin light, and it dims toward the glass. Before: flat dark bands that read as a slab.
- The hinges are real hinges now: two satin leaves (sash and bar) with two screws each, a round barrel on the seam half the bar's height, lit from above with a dark underside, mirroring the cabin at its rims, a sharp glint along its top, three knuckles with dark joins; the barrel shadows the lower leaf. Before: flat grey tiles.
The opening hopper is still out. Clean console; Tom judges.

Tom: "better -- hinges look off -- the inner reflection in the netal of the window seems strange still".
- The frame's inner metal (its sides between face and glass) is satin anodised now: reflectance 0.35 (was 0.7), its mirror blurred wider (1.1, was 0.7) and at 0.6 of the metal's colour (was 1.3), and it keeps more of its own shade. It no longer reads as a sliver of mirrored view.
- The hinges are two small barrels let into the bar on the seam, in the bar's own finish: 4 cm long, round and lit from above, a soft sheen on top, one fine join for the sash's knuckle, a soft shade under each. The screwed leaves are gone.
Clean console; Tom judges.

## Clipping at tunnels and overpasses (2026-11-29)

Tom: "some of the tunnels and overpasses eem obliquely aligned on the railroad meaning we sometimes clip -- lets ix that".
- Overpasses: a skew road deck was rotated whole about the line (up to 0.5 rad), so its far abutment and its 12 m wing walls swung across the tracks. Now a skew bridge shears: its deck and parapets run at the road's angle (up to 1.1 rad), its abutment and wings stay along the line at z = -10, so nothing crosses the tracks.
- Tunnels: the mapped hills cross the line at an angle; where a hill rose before its mapped tunnel began, the land stood over the track and the train clipped through it. Now, outside a tunnel (2 m to spare at each mouth), landO keeps the land under the bed across the corridor (4 m on our side, 10 m on the far side) and lets it rise 1:1 beyond: a cutting. The tunnel spans are baked into the land code from tunnels.json.
Checked: under the skew deck at 8.2 km the abutment stands along the line; the mouths at 56.9, 65.9 and 68.8 km show clear cutting walls. Clean console; Tom judges in motion. Next asked: a touch-up of the route strip.

Tom: "Clean, commit all" (2026-11-29): the frame's close-up fixes and the clipping fixes.

## Route strip 1: look and fit (2026-11-29)

Tom: "the route UI can benfit from a small update and touch up as well"; picked: next stop, line detail, look and fit.
Look and fit: the strip drops its dark box for Bar v3's voice. The station in Iosevka Term Slab 800 caps with a 3 px dark edge; km and speed in slab 500, 11 px, with the halo; soft glass behind (blur, half brightness), faded out at its edges. The line is white with a dark edge; ticks with dark edges. The track is a 44 px drag target. The dot is a small train in side view, in the toy's ink, with a dark edge. Clean console at x=14420; Tom judges.

Tom: keep it (2026-11-29).

## Route strip 2: line detail (2026-11-29)

The line shows its character: blue where water lies within 250 m of the line for 400 m or more (Lake Zurich, the Walensee); dark with a pale edge through each tunnel; a short bright mark on each rail bridge of 40 m or more (rivers and long spans; the 29 short road underpasses would read as a barcode). Each keeps 3 px; ticks and the train draw over them. Clean console; Tom judges.

Tom: keep it (2026-11-29).

## Route strip 3: next stop (2026-11-29)

On the way, the strip's left reads NEXT · <stop> · <n> MIN (ARRIVING · <stop> in the last 20 s); at a platform, its name; in express, EXPRESS · <nearest station, km>. The minutes come from the ride's own braking run within 2.5 km of the stop, and from the cruise pace plus a stop's slowing beyond. Each lap draws its own stops, so a station this run passes without stopping draws a dim tick; in express all do. Right side unchanged (km, speed). Clean console; Tom judges.

Tom: keep it (2026-11-29).

## Bug: daylit ground and flashes in tunnels (2026-11-29)

Tom: "daylit lit ground beside tracks when in long tunnels -- pixellation and black flashes on the tunnel sides". Causes: the land had no tunnel rule, so where it lay at bed height it showed through the tube's open floor in daylight and fought the bed; props (trees, posts, cars) could stand inside the tube; the bed's far verge and bank were grass in a tunnel too, and lit with full daylight near the mouths while the walls took only sky light. Fixes: no land inside the near tunnel's tube; no prop stands in it; both walls reach 1.4 m below the bed; no grass in a tunnel; past the first few metres the bed takes the walls' sky light. Checked at the Kerenzerberg tunnel's mouths and middle, outside view alone: no green strip, no blocks. Clean console; Tom judges.

## Bug: the orb in the night sky (2026-11-29)

Tom: "weird orb in sky when at night", with a still of a tall pale column. It is the lamp beam on the post beside the line: a flat additive panel 3.2 m wide that rain brightens. Stopped by a lamp, the panel stands some 3 m from the eye and fills the window as a pale column over the sky. The beam now fades out within 9 m of the eye; lamps further along keep their cones. Checked held at a lamp at night in rain: the post reads as a dark pole under its bar. Clean console; Tom judges.

## Bloom calmer at night (2026-11-29)

Tom: "bloom blooms are too intense esp when a roof reflects them". Night bloom strength 0.7 to 0.45, its threshold 0.8 to 1.0, radius 0.55 to 0.5 (day unchanged). A wet roof's glints of the moon and the town lights are capped under the glow's knee, so a glint stays a glint. Clean console; Tom judges.

Tom: keep all three (the tunnel, the orb, the bloom; 2026-11-29).

## Window 3: the hopper opens, on the new frame (2026-11-29)

The hopper is now a real sash: satin rails 2 cm wide round its glass, as deep as the frame's inner side (3.9 cm), hung on the hinge barrels at the seam in the cross bar. Shut, it shows as a slim rail inside the frame's ring, with a dark seam between them. A click on the top pane, or O, tips its top in by 26° over 0.8 s (reduced motion: at once). The shader casts each ray into the sash's own frame, so the rails, their inner sides, the top end, the bottom rail (drawn by the cross bar) and the glass all tip together. Drops, smudges and fog stay on the glass as it tips, and its mirror image tilts toward the cabin floor. Over the sash, the view comes in unglazed; from the seat the tipped sash hides that gap, as a real one does. The sound: an open hopper lets in part of what the open door does (the low-pass opens 60 % of the way, the stage widens a little). Also fixed: the stage's pointer capture sent every release to the stage, so a plain click never leaned to the glass; the press now notes where it began. Clean console; Tom judges.

Tom: keep it (the opening hopper, 2026-11-29). How to play lists the click on the top pane and O.

## Sound: a real standstill (2026-11-29)

Tom: "the stationary sound of the train is the sound of it on cruise speed". First try: the recording's standstill tail (sound/idle.mp3, 6.8 s) as a loop. Tom: it has "a high pitched whine sound to it that's emblematic of a train running at speed", and "a constant repeat of hissing": the clip holds a 4 to 8 kHz hump, and at 5 s its loop repeats plainly. Pulled; idle.mp3 stays unused. Tom's lead: the running sound without its whine. At rest the cruise loop now passes a 450 Hz low-pass, under the motors' whine tones the loop carries (735, 797 and 1600 Hz) and its rush; the low-pass opens to 20 kHz between 0.5 and 8 m/s. The cruise loop runs 35 s, so no repeat shows. Tom judges by ear.

## Interior 1: panel seams (2026-11-29)

Tom picked wall details; one at a time: seams, then a coat hook, a seat-number plate, an emergency hammer. The wall round the window is now three panels: the window's moulded panel, a pier panel each side 9 cm out from the reveal (a shade darker), and a lower panel 7 cm under the sill. Each seam is a fine V-groove, about 3 mm, with a lit lip on its lower or outer edge; it holds at least a pixel and never crawls. From the seat the wall shows as a narrow strip, so the seams sit where it shows. Clean console; Tom judges.

Tom: keep them (2026-11-29).

## Interior 2: a coat hook (2026-11-29)

On the left pier panel, 10 cm out from the window and 6.5 cm under its top: a satin plate (2.2 by 4.4 cm), a peg that rises out from it, and a round knob 3.2 cm out from the wall. The ray meets the knob and the peg at their own depth, so the hook shifts against the wall as the head moves. The lamp above throws a soft shadow of it down the wall. A first peg of 4.5 cm read as a long stick from the seat's angle; now shorter and stouter. From the seat it sits at the left edge of a wide screen; dragging the view or leaning shows it whole. Clean console; Tom judges.

Tom: keep it (2026-11-29).

## Interior 3: the seat-number plate (2026-11-29)

Beside the window's top-left corner, on the window's own panel (the pier sat at the screen's edge on narrow screens): a dark anodised plate 4.4 by 2.2 cm, white numerals 45 and 46 either side of a thin rule, a bevelled edge lit along its top, and a soft contact shadow under it. The lettering is a small canvas in Gabarito, the page's font. Clean console; Tom judges.

Tom: keep it (2026-11-29).

## Interior 4: the emergency hammer (2026-11-29)

A red hammer in a grey bracket under the seat plate. Tom: "get rid of the emergency hammer". Pulled before commit; the wall keeps its seams, the hook and the seat plate.

## Bug: the cross bar's underside drew black (2026-11-29)

Tom, with a close-up from below: "clumsy geometry of the cross bar on the window". The bar's top and bottom faces mirrored the bokeh texture, which the page renders only while the pane holds fog; in clear weather it stayed black, so the underside drew as a solid black band. Both faces now use the satin shading of the frame and the sash, which mirrors the live view (the land below, the sky above) and takes the sun on the top face. Checked leaned close, looking up, clear afternoon: a dark satin underside with the land in it. Clean console; Tom judges.

## Window: one rail line for both panes (2026-11-29)

Tom: "the top half having an extra inset which actually breaks with the glass pane edge on the segment below". The hopper's sash set its glass 2 cm in from the frame, while the main pane ran to the frame's edge, so the glass edge jumped at the cross bar. The main pane now has a glazing rail of the sash's profile, fixed in the frame (the same ray test with no tip): a satin face, inner sides, a seal at the glass. Both panes' edges now line up through the bar; the cross bar's underside is that rail's top side. The pane's two etchings move in by the rail's width. Tom also asked about the slot in the frame's top middle: it is the hopper's latch plate, and reads as a vent. Clean console; Tom judges.

## Window: the latch redrawn (2026-11-29)

Tom: "Redraw as a latch". The old plate with a dark finger slot read as a vent. Now a raised plate in the ring's own satin, a shade darker, its top edge lit and its bottom edge shaded, carries a round grip bar 6 cm wide standing 1.5 cm proud of the face (it shifts against the ring as the head moves), lit along its top, its underside turned from the light, with a soft shadow under it. A first pass drew the grip uniformly dark and read as a slot again; lifted. Clean console; Tom judges.

Tom: keep all three (the underside, the shared rail, the latch; 2026-11-29).

## Faraway haze: a valley layer (2026-11-29)

Tom picked valley haze layers. By day a second haze now lies on the lake and the valley floor: a 130 m scale height from the lake's level, integrated along each sight line, over the thin blue air (1.5 km scale height) already there. Low far things sink into it (the Walensee's far water and the foot of its cliffs, Lake Zurich's far shore and the water before it), while ridges and hilltops stand clearer above it. Where the layer leads, the haze turns milky: paler and less blue. Night keeps its own 90 m valley haze; rain still thickens the air as before. Checked in the afternoon at the Walensee and at Oberrieden, outside view alone. Clean console; Tom judges.

Tom: keep it (2026-11-29).
