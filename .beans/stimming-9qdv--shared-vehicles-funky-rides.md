---
# stimming-9qdv
title: 'Shared vehicles: funky rides'
status: in-progress
type: task
priority: normal
created_at: 2026-12-25T02:21:44Z
updated_at: 2026-12-26T22:45:49Z
parent: stimming-9y5h
---

Tom, 2026-12-24: "lets get some funky rides too -- super cars -- boy racers -- johnny bakskes -- absolute pieces of shit - military vehicles -- as well as an Acura EL 2000 in metallic pthalo green". One kind at a time in City lab, each with his look. No maker's name in a label.

- [x] Compact sedan of 2000, in metallic phthalo green, with the metallic finish
- [ ] Tom's look at the compact sedan. 2026-12-24: "acura is not good -- pls base on photos you seke -- verify with e first": show him the photos and the list of faults, and wait for his yes before the rework
- [ ] Supercar
- [ ] Boy racer
- [ ] Johnny bakske
- [ ] Wreck, with the rusty finish
- [ ] Military vehicles, with the matte finish

## Faults of the compact sedan against photos (2026-12-24)

Photos: youtube.com/watch?v=LLqrjdUj6lE (a green 2000), flickr.com/photos/fodenalpha/37375770924 (side), flickr.com/photos/skinnylawyer/7889965446 (rear), pbrauctions.com/lot/151541/acura-el.

- Body: too soft. No crisp shoulder, no flares, no bonnet creases, no step at the bumper.
- Glass: plain black, no cabin. The pillars are thick painted beams. The side windows need one arc with a black frame and a bright line.
- Lamps: flat strips. The real ones have depth, a round reflector and a slanted inner end.
- Tail: plain bands. The real lamps slope, and the plate sits in a recess.
- Wheels: thin flat spokes. The real ones are a full five-point star.
- Paint: too light and too yellow. City lab has no sky for it to mirror.

The rework waits for Tom's yes to the photos.

## Side profile and tail lamps (2026-12-24)

Tom: "acura looks not convining -- tai lights dont look convincing -- we neeed side rofiles". The measured sheet is docs/plans/compact-sedan.svg, drawn by compact-sedan.mjs; its points are the source for the rework. It lies on the maker's side drawing within about 2 cm. The rework waits for his yes to the sheet.

## Tail lamps, second drawing (2026-12-24)

Tom: "impressive but tail lights not quite", with the maker's workshop manual for 1997. Page 20-76 has a straight rear view; page 23-74 has the two lamps. Corrected in compact-sedan.svg: a round outer top corner, a level line between red and clear, a 55 mm step instead of 90 mm, the boot lid's edge nearer the middle, rims, ribs and a reflector.

## The sheet is approved (2026-12-24)

Tom: "yes well done" to the tail lamps; then sides and front; headlamps traced from a photo of a green 2000; "pls grill middle bar is same width -- ensure alignment -- then let's produce". The 3D body follows docs/plans/compact-sedan.mjs. This car may use about 15,000 triangles near; City lab gets a simple sky for its cars.

## The close-up body (2026-12-24)

shared/vehicles/compact.ts builds the near car from the sheet: body, see-through glass, cabin, lamps, grille and five-spoke wheels. It has 21,214 triangles near, above the 15,000 planned; the far car keeps 1,892. City lab's cars mirror a simple sky. Not done: the glass in the WebGPU rig. Tom's look is open.

## Higher fidelity (2026-12-25)

Tom: "lets actually do a better job here -- the headlights etc -", "I want this model to be higher fidelity than the rest", "the trunk and hood etc -- the body looks a lil fucked", "esp hood indentations etc". Checked against close photos. New: a bonnet and boot lid as one smooth height each, with two creases and a crisp rear edge; the bonnet gap along the lamps; headlamps with a housing, bowl and bulb behind a clear cover; ribbed tail lamps behind red and clear covers; a mesh grille; new wheels, tyres, mirrors, handles, seats; darker phthalo green. 127,000 triangles near, 1,892 far. Tom's look is open.

## The boot, corrected (2026-12-25)

Tom: "the slant up on the trunk is not there in real life -- pls consult photos and the diagrammes / manual I sent you". Checked against a straight side photo, a rear corner photo and page 20-76 of the manual. The rear pillar now flows into the side with no rising ledge, the boot lid is level and drops 2 to 3 cm to its rear edge, and the rear window has the width of the manual. Tom's look is open.

## Hood and tail lamps, evened out (2026-12-25)

Tom: "much better pls watch curvature of tail light -- i see a wobble -- same for the pattern of hte hood -- there's an updent central on the hood and we gotta model that well", with the front of the car's Japanese twin (jdmcalifornia.com, frontend-002). The body over the bumpers has its own even outline, front and rear, so the lamps lie on a clean curve. The tail lamp's edge is level, then straight down to its inner end. The hood's middle stands 11 mm proud between two crisp lines that run from the ends of the grille to the cowl. Tom's look is open.

## Front and rear, after Tom's photos (2026-12-25)

Tom: "frint end way too chonky and misaligned -- space above the headlights is a straight angle down", "lets bring a cover over the headlights", "also way too straight edged", with photos of a real car (not in the repo). The hood is up to 3 cm lower and rolls down softly onto the lamps and the grille. The headlamps have a clear cover that stands 4 mm proud, with a round edge. The rear corners and the edge of the boot are round; the plate sits in a deep bay with soft sides; a groove runs round both bumpers. New: round five-spoke wheels and mud flaps, as on that car. Open: its sunroof and its seats with a hole in the headrest. Tom's look is open.

## Body in Blender

- [x] Tom's yes to the bare body shape
- [x] Cut in lamps, grille, windows, gaps and wheel openings
- [x] Tom's look at the car with its parts: keep refining, one step at a time
- [x] Paint: a physically based metallic coat (tinted flakes and pigment under a clear coat), and shapes in City lab's sky for it to mirror. Tom asked for a little duller, then: paint is ok
- [ ] Thinner panel seams: soft, shallow grooves in paint with a 1 mm dark foot, which run out at the free ends of the hood and the boot lid. On the test page, Tom's look is open
- [ ] Headlamps: silver dishes, a rolled lip round the bowl, a collared bulb, prisms behind a smooth amber cover in a thin frame, all under a hazy plastic cover. On the test page, Tom's look is open
- [x] Tail lamps: outline and inner lines measured on the photos, matte red and clear parts, bulb shadows. Tom: lights look good now. The lit lamps get their own test later
- [ ] Glasshouse and trunk: windshield seal and black border, chrome line, painted mirror corner, recessed side glass, roof grooves and rear window measured on five photos; the boot lid flat with a tight rear fold. On the test page, Tom's look is open
- [ ] Front bumper and grille, measured on two photos: a flat chrome band with wide lower curves, a grey bezel, a black mesh, a short middle bar, a painted panel with its own seam, a scooped lower opening and two-part amber lamps. On the test page, Tom's look is open
- [ ] Front, second pass from Tom's notes: headlamps closer to the grille, a wider and taller grille, the hood's raised middle runs on into the grille panel, the maker's badge on the grille (Tom, 2026-12-25), the headlamp's bowl and bulb point straight ahead, a parking light bulb behind the amber cover. On the test page, Tom's look is open
- [ ] Tires, rims, wheel wells, windshield edge and sunroof on the test page, Tom's look is open. The tire is 195/55R15 with its tread and rings in the shader. The rim is one closed shell with its own unwrap; a script finds no open edge in any wheel part. The windshield seal follows two photos without steps. The sunroof is tilted, with a smoked wind deflector
- [x] Exhaust with a silencer box, a hollow pipe and a notch in the bumper; sunroof 7 cm further forward (Tom, 2026-12-25)
- [x] The front is back to commit da878a4d2: no lean on the headlamps, no drawn-in bumper corners (Tom, 2026-12-25: "we made serious regressions n the front of the car -- go back two steps")
- [ ] Headlamp outer sides are still too vertical and boxy for Tom. Leaning the skin bent the hood seam and the lamp's top edge, so do not do it that way
- [x] The wind deflector is off for now (Tom, 2026-12-25: "take off the windbreak for now"). Its code is in commit e78f5fc90
- [x] Greenhouse, from Tom's notes and photos (2026-12-25): square mirrors on a short neck; one even windscreen, level with the roof; thin black window frames; side windows that bow out; the door's top 40 mm further out, so the pillar is as wide as on the photos; tinted, see-through sunroof
- [x] Boot: the lid's seam runs to the rear window, a badge on the lid, a black strip over the plate. A floor closes the car from below (Tom, 2026-12-25: "just manifold the underside of the car")
- [x] The rare car comes on 3 pages in 10, in every toy that uses the cars: Transit hub, Robot car park, Tarp wrap (Tom, 2026-12-25: "let's have ANY toy that uses the vehicles /cars -- have one acura spawn 3/10 chance")
- [ ] Work in Blender from here (Tom, 2026-12-25: "lets work from Blender only for now re: model fidelity"): levels of detail and a PBR pass, with better shading on the tail lamps and rims. A first test: 28% of the triangles (65,600) looks like the full car. Below that, plain decimation tears the body, so the lower levels need a clean mesh with baked maps
- [x] A clean body in Blender: 15 panels (hood, wings, doors, body side with roof, bumpers, boot lid, grille panel, sills, glass), all in quads, each a closed solid. One layout gives three levels: 65,000, 16,200 and 4,100 triangles (Tom, 2026-12-25: "Can we clean up the topology so that we ave an icornclad model?")
- [x] Windscreen in Blender, measured on three photos that agree within 5 mm: its side edges sat up to 45 mm too far in. A slim painted pillar, a rubber seal, a black border and one smooth pane (Tom, 2026-12-25: "see how off the windshield is")
- [x] Window frames, side glass and bright trim in Blender, flush with the doors. The outline of each pane had straight steps of up to 705 mm that cut up to 27 mm into the curved side; now all lie on the skin (Tom, 2026-12-25: "You can see the mehs isnt flush -- passenger window door frames and trim", "window panes do not follow curve of the carroserie")
- [x] The windscreen rubber is 6 mm wide, was 17; rubber and black border together are 21 mm, were 46 (Tom, 2026-12-25: "windsield rubber seal stil lway too thik")
- [x] The hood seam runs in one easy curve to the windscreen
- [x] Wheels in Blender, all closed, in three levels (18,500, 11,600 and 3,600 triangles each): five flat spokes with a bevel, satin silver paint, brake dust, rusty disc, black nuts
- [x] The corner of door, wing and windscreen: the trim over the doors runs straight to one point, the strip under the glass ends against it, the seam to the windscreen lies on the skin in a round bend, and dark strips lie behind the seams (Tom, 2026-12-25: "weirdness here still -- pls make flush")
- [x] Rear window in Blender: one even surface, a rubber strip, a black border, 13 heating lines and two feed bars. It is closed at all levels (Tom, 2026-12-25: "rear widnow is fucked and needs integrated horizontalheating lines")
- [x] The hollow under the rear pillar, up to 17 mm deep, is filled, and the fuel door line lies on the new surface (Tom, 2026-12-25: "indented -- why .. not snooth")
- [x] The windscreen pillar is a round tube of even width. Its inner edge sat about 25 mm too low; three front photos and the photo from above agree
- [x] The plate recess is body-colour metal, one sheet with the boot lid. The boot seam shows from the lamps down to the bumper and along it (Tom, 2026-12-25: "trunk seam")
- [x] Taillights in Blender, all closed: on each side two covers with a rolled edge (red over clear), two housings with a ribbed chamber, two rubber rings. The brightness of the backs is read from the photos (Tom, 2026-12-25: "Yes, do the taillights")
- [x] Headlights in Blender, all closed: a clear cover with a rolled edge, one silver sheet with dish, bowl, rolled ring and amber frame, a bulb in its collar, a ribbed amber lamp under a smooth cover, and a rubber ring. The dent beside the bumper lamp is out (Tom, 2026-12-25: "Yes, do the headlights")
- [x] Both front wings draw in by up to 14 mm between the shoulder and the flare of the arch; all their edges stay (Tom, 2026-12-25: "this can be tapered inward a little on both sides")
- [x] Both windscreen pillars are the same to 0.0 mm, 28 mm wide under the roof and 36 mm at the foot (they ran from 22 to 45), and the rubber turns to the hood in one round bend (Tom, 2026-12-25: "ensure that the front pillars beside the windshield are consistent")
- [x] Side mirrors in Blender, fitted on six photos: a shell with the line over its front, turned back 19 degrees, a black lip with glass, and a painted foot that runs out over the mirror corner. One mirror is 2,914, 1,102 or 332 triangles, by level. No open edge at any level. On the test page, Tom's look is open
- [x] Grille in Blender, measured in 3D from three photos: the face leans back 47 mm, the chrome band dips in at its foot, a deep dark tub holds a wire mesh, the bar is a blade with round tips, and the badge stands on a chrome pod. The painted panel round it is new and closes the gap under the band. 5,762, 2,814 or 916 triangles, by level. No open edge at any level. On the test page, Tom's look is open
- [x] Wipers and washer jets in Blender, measured in 3D from three photos: both pivots sit toward the driver's side, each blade is a rubber lip under two yokes and a slotted bridge, and the arm goes from a wide foot to a slim strip. The rubber follows the glass within about 3 mm. Tom, 2026-12-25: "make the lines smooth and tapered -- lots of squigglies": each blade is now one slim back that thins out to both tips, and each arm is one long taper. 3,500, 1,056 or 272 triangles, by level. No open edge at any level. On the test page, Tom's look is open
- [x] Window seals (Tom, 2026-12-25: "check the window seals and placement"): the windscreen's black border is 78 mm at the foot with one round corner, both end panes run on under their rubber, and each side window has a closed rubber bead. A black strip closes the light gap between the doors. No open edge at any level
- [x] The rear window's heating lines run level: each keeps one height within 0.1 mm (Tom, 2026-12-25: "horizontal heating lines")
- [x] The four door windows go down in the viewer, each on its own circle inside the door: a button for all, one per door in Controls, and V while driving. Tom's look is open
- [x] The cabin in Blender, measured on the photos: a pale dash with one broad hump, dials, a dark middle stack, cream seats with bolsters and an oval hole in the headrest, a rear bench, door panels with a sweeping armrest, console, handbrake, three pedals, carpet, shelf with the third brake light, belts, mirror and visors. The dials, stack, pedals, console and the lower half are partly guesses, since no photo shows them well. In the viewer the gear lever and the steering wheel move. 46,176, 12,772 or 4,000 triangles, by level. No open edge at any level. On the test page, Tom's look is open
- [ ] The rest in Blender: door handle openings
- [ ] The full car has 440,866 triangles on the test page, far over the budget of 155,000
- [ ] The toys load the Blender model in place of the one from code
- [ ] The body's shell has open edges: close it, or say which edges stay open, and unwrap it (Tom, 2026-12-25)
- [x] In the repo and in City lab: the smooth body, windshield and painted pillar, wrapped wind deflector, wheel wells, night lamps with halos, indicators
- [x] Ultra rare car in the vehicles module, 1 page in 250, or ?rare (Tom, 2026-12-25)
- [x] The rare car drives in Transit hub, seen by day and at night; its left indicators blink at the junction. It never waits in the dark, and from a distance it is the far model
- [x] The lower corners of the front bumper draw in, after the maker's front drawing (Tom: "a little boxy on the sides there")
- [ ] The rare page starts about 3 seconds later, since the body is built in code. Make it faster
- [ ] The close body builds in about 1 second: make it faster before it goes in
- [ ] Tires
- [ ] A basic interior, from photos
- [ ] Put the skin in the close car: the 704 cage points ship as code, and the page builds the smooth surface from them
- [ ] Bring the triangle count back near the budget of 155,000

Tom said GO to Blender for the painted body only. The bare body is fitted to 13 photos at once. The scripts and the model stay outside the repo.

- [x] Smooth, tapered lines on the body (Tom, 2026-12-25, as above): a script takes the short waves out of ten panel lines, the windscreen's edge, the rear window's edge and the side windows, and keeps the real corners. No line moves more than 7 mm. The gap between two panels narrows to 42% at the ends of a seam. The fuel door has even round corners. No open edge at any level. On the test page, Tom's look is open
- [x] A silly driving mode in the viewer (Tom, 2026-12-25): "give me controls for headlights, indicators -- just simple", "always a 5-speed manual"

The Drive button on the test page starts it: an endless parking lot, cones to hit, firm springs (Tom, 2026-12-25, on the first try: "v wobbly and strange"; the body now leans at most 2.7 degrees in a turn and 1 degree under braking), a 5-speed manual with reverse and neutral, a handbrake, headlights off, low or high, indicators, hazards, brake lights, and night. One frame takes 5.4 ms to draw at 1826 x 1852. It lives in the viewer only, not in a toy.

### The cabin from real interior photos (2026-12-26)

Tom: "lets find photos of the interior of a 97-00 honda civic or Acura EL pls", "allow me to pick the right interior", "the interior would only really show in ful ldetail on max fidelity -- any LOD down will have a simple version".

- [x] Tom picks the interior from five. Tom, 2026-12-26: "A -- the EL parts are correct as well": cream leather, dark wheel, 5-speed, with this model's dials and middle panel
- [x] The cabin follows the picked photos, in Blender. Two photos give the places of 27 points on the dash, to about 5 mm. New: the middle panel with vents, clock, hazard button, eight heater buttons, two sliders and the radio; a pocket and a socket under it; side vents; glove box lines and handle; a shelf, a lever frame and a leather boot; a wide wheel pad with four arms; door pockets. One drawn sheet holds the faces of the dials, the radio, the heater and the clock. The needles for speed and engine turn in the test drive
- [x] Full cabin only in the finest level. Each level down gets one simple cabin: 58,584 triangles against 4,632, before the pillar trim

Reference pages: [1999, 5-speed, cream leather](https://hondaswap.com/threads/1999-acura-1-6el-exclusive-in-usa.471508/), [1999, cream leather](https://www.reddit.com/r/Acura/comments/15q7g49/my_first_car_a_99_acura_el/), [2000, black leather](https://www.copart.com/lot/76047113/Photos/salvage-2000-acura-1-6el-premium-ab-edmonton), [2000, grey cloth](http://gtcarlot.com/data/Acura/EL/2000/61287596/Dashboard.html), [dials](https://www.ebay.ca/itm/286796596189). Links only: no photo goes in the repo.

### Roof, mesh flow and front window pillars (2026-12-26)

Tom: "there's weirdness on the roof -- topo flow seems strange here as well" (two pictures, five arrows). "can we please do something about those front window pillars lmfao".

- [x] The odd line on the roof was an old dark strip from the first model. It ran on its own way and crossed the mesh. A new strip runs from the corner of the windscreen to the rear window, and the roof's mesh has it as a border
- [x] The roof is three grids by three with the sunroof in the middle. Its lines run straight to the glass and to the strip
- [x] The sunroof panel is new: quads, a dark frame, 38 mm open at its rear edge as before
- [x] Wing, body side and front bumper: the cells even out across the inner borders of each panel
- [x] Front window pillars: half as many mesh rows on the painted strip (8, not 16, in 30 mm). A pale trim inside each pillar fills the room between the windscreen and the door glass, so the pillar is solid from both sides
- [ ] Tom's look at the roof, the pillars and the cabin. First look, 2026-12-26: "Wayyy too bulbuous -- we have reference photos for crying out loud -- pls do visual cheks -- the inside looks FUCKED -- this is a regression"
- [x] What was wrong, found by rendering from the camera of the interior photo and laying the two over each other: the dash had one hump 110 mm high and 0.8 m wide (read wrongly from a photo through the windscreen); the middle panel stood on a fat pale frame; the pillar trim was a tube 66 mm deep; the phone level had fallen to the coarsest cabin
- [x] Now: a low, flat dash with a hood 55 mm high and 0.38 m wide over a pocket for the dials; the middle panel nearly flush with a thin rim; one dash colour; a flat pillar trim 29 mm deep; the old door speaker back in place of the pockets; the phone level keeps smooth seats, dash and wheel, and leaves out only the small parts
- [x] Laid over the photo, the dash line, the hood, the wheel, the middle panel, the radio, the pocket, the glove box and the side vent agree within a few centimetres
- [x] Tom, 2026-12-26, with a picture of pale slivers at the windscreen's edge: "inner pilalrs ar ebleeding through - cannot this be a contiguous mesh?" The loose pillar trim is gone. The panel of the body side and roof is now one closed mesh: an inner skin, welded to the outer one by a dark wall along every edge. In the cabin the inner skin is the lining of the roof and of the front and rear pillars, 22 mm in; elsewhere it stays 4 mm in and dark
- [x] The crumpled look inside the pillars came from 6,774 leftover faces of the first model's lining. They are out
- [x] The lining has its own material with a little glow, since it faces away from the sky and showed black. The visors share it
- [ ] Inside: the middle pillar has no lining (it belongs to the door frames), and the front pillar's lining is as narrow as its outer strip, about 30 mm, where the real trim is about 80 mm

Checks: all levels have 0 open edges and 0 over-full edges. Test page: 452,234, 165,196 and 70,878 triangles; no console errors at full and phone level; the working copy of the car code passes the type check. Not checked: a real phone, and the far level by eye.

### The model in the repo (2026-12-26)

Tom, on the one-mesh roof and pillars: "finally -- commit this model for sure".

- [x] `tools/compact-sedan/`: the Blender file (4.6 MB, the current parts only), the builders, the steps, the car's lines and a README. `tools/` does not go to the public site. No photo is in it
- [x] Tom: "watch for curvature here n bootm" (picture of the rear lower corner of the side windows). The bright strip bulged out and curled back to a point at the door's seam. On the photos it comes down upright, turns in a tight corner and runs along the belt. Now it does, with a corner of 30 mm, and the small window follows it. Checked from the cameras of two photos
- [x] At that corner 12 bright faces of the first model showed as a shard. They are out
- [x] Tom: "lets clean up interior a bit more pls". Done in this pass: two solid cheeks join the middle panel to the tunnel, in place of two thin posts; a flat, pale trim covers the pillar between the doors, with the belt on it; the rear headrests are plain pads; the speaker cover has the door's colour; the seat rails end under the seat
- [x] Tom, 2026-12-26: "clean interior dashboard". The pocket for the dials is dark inside and has upright walls and a level sill; the middle panel and its black part have smooth outlines in place of straight cuts; the vent slats are a lighter grey, so they show; the glove box has one fine, unbroken gap in place of four loose strokes; the vent beside the driver's door stands clear of the hood; two stray strokes left of the steering column are out; the lining at the foot of the front pillar no longer ends in a ragged edge. Laid over the interior photo again: the same agreement as before
- [x] Tom, 2026-12-26: "the EL ahs a tiny horizontal brake light strip in the center where the boomboxes are by the window". A pale housing 204 mm wide stands on the rear shelf with its top at the glass; a red strip 176 mm wide and 20 mm tall shows through the clear glass over the black band. It burns only while the car brakes. Least room under the glass: 3.3 mm.
- [x] Tom, 2026-12-26: "lets pbr and refine the leather seats some more". The seats are one leather coat with its own material: a tiling normal map and a roughness and shade map (0.2 m tile, 512 px, drawn by `hide.mjs`: fine pebble grain, soft swells, 10 short creases). Each panel has its own turn of the grain. Seams are cut into the mesh and shaded; the front seat has a flat middle panel with bolsters, as in the reference photo. The far level keeps plain seats.
- [x] Tom, 2026-12-26: "when the lights are on and the top glows -- the bottom white strips darken -- shader error". The pale strips keep their brightness beside a lit lamp. "the middle inner portio of the taillight laos has stop lamps": the inner lamps on the trunk lid light up as stop lamps, each with a bulb.
- [ ] Tom's look at the corner, the cabin, the dashboard, the seats, the third brake light and the tail lamp fix. Then the Blender file in `tools/compact-sedan/` gets this state
- [x] Tom, 2026-12-26: "lets also work on how the taillights are shade and how they work", and "the taillights glow". Built in the working copy: the tail lamps glow dimly with the headlights, all four lamps brighten on the brake, the pale inner strips light white in reverse, each with a small halo. Seen at the full level by day and night. Tom has not judged it.
- [ ] Tom, 2026-12-26: "lets clean up the dahsboard and stearing wheel". After the tail lamps, alone.
- [ ] Tom, 2026-12-26: "LOD mesh clean up needs to happen tho". Panel triangles now: 432,812, 145,774 and 51,456. The headlamp reflector is the largest part at the two lower levels (9,520 and 2,880).
- [ ] Seen and left: a faint crease in the paint beside the new corner, at close range; the dark fold of the rubber in the small window's corner, 5 mm

## 2026-12-26, later: plate recess, plates, boot lid mesh, front bumper

All of this is in the working copy and the Blender builders, not in `shared/`. Tom has not judged it.

- [x] Tom: "licence plate well is straight edge bottom and top -- check trunk photos to see seam". The recess is a rectangle now: top at 0.872 m, bottom at 0.695 m, corner radii 6 and 10 mm, 19 mm deep.
- [x] Tom: "pad topo on trunk" (a wireframe picture). The boot lid has one column between the recess and the lamp, and its rows run straight across. The recess floor is one even grid.
- [x] Tom: "Lets pick between two licence plates here": a short plate and a long plate, with the two texts that Tom gave. Both are built in Blender and drawn on a canvas at run time. The viewer has a Plate row. `makeCar` takes `plate: 'short' | 'long'`; short is the default. The long plate follows Tom's photo of a real one.
- [x] Tom: "front bumper .." (a picture of a dark hollow beside the amber marker). Cause: the free smoothing there pulled the side inward by up to 14 mm at 0.39 m height. A thin plate (least squares on the mean of the neighbours) replaces it. The sections through the side are convex now.
- [ ] Tom: "edges may be a bit too round" (the outer tail lamp). Compared with a rear photo from a like angle: the lamp's outer lower corner is rounder than the real one, where the pale strip ends in a near point. The upper sweep matches. Not changed: the unlit lamp look is approved, so the outline waits for Tom's word.
- [ ] Seen and left: the real lid seam lies about 35 mm below the recess, the model's 57 mm; the model's lamp is about 154 mm high at its inner end, the real one about 174 mm.
- [ ] Tom: "can we get suspension modelled in blender as well - -and then after -- lets pbr in blender the car for cycles -- and then let's try and finish this -- lets clean up the LOD models so that this is ready for production". Not started. One at a time, after the dashboard.
- [x] Tom: "can you spin up a claude page for the car viewer that I can shre publicly". A second private page exists with the same build and no local paths in it. Tom turns sharing on himself.
- [x] Tom: "Can you pass me a detailed init script for GPT Astra". A brief for the car work is in the session notes folder, outside the repository. It holds no personal details.
- [ ] Tom: "it's time to pull out this car to its own diorama". Planning bean: `stimming-tr5e`. No build.

Checks: all levels have 0 open edges and 0 over-full edges. Test page: 452,202, 165,268 and 71,102 triangles. No console errors at all three levels. The working copy of the car code passes the type check. Not checked: a real phone.

## 2026-12-26, later still: recess rim, door shoulder, proud tail lens

In the working copy and the Blender builders. Tom has not judged it.

- [x] Tom: "weirdness in plate well" and "pls bevel more edges by the rear plate well". The rim of the recess is a 6 mm roll now, then a steep wall and a small foot (8 rings, was 5). A thin plate fairs the lid within 45 mm of the corner between the recess and the lamp, so the crease under the corner is gone.
- [x] Tom: "fix wobble" (an arrow at the rear door under the belt trim). Cause: the old skin has flat bands under the belt. From the middle of the front door rearward the top 12 mm tucked in less than the band below it. A thin plate fairs the top 50 mm of both doors, and the seam line between the doors takes a fair curve there. Measured after: the inward step per 6 mm of height falls steadily from the top, at every place along both doors.
- [x] Tom: "the taillight -- not fat -- pbr and displacemnt pls". Displacement only: the lens cover stands 4.5 mm proud in its middle, with a round shoulder 28 mm wide. The material is as before, because Tom asked for a matte lens earlier.
- [ ] Tail lamp materials: a physically based pass on the lens (gloss, ribs, depth). Not started. It waits for Tom's look at the proud lens.

Checks: all levels have 0 open edges and 0 over-full edges. Test page: 452,682, 165,652 and 71,102 triangles. No console errors at all three levels. Not checked: a real phone.

## 2026-12-26, afternoon: light through the tail lens, flatter lens, short plate, self shadow, orthographic views

In the working copy and the Blender builders. Tom has not judged it. Each addition was checked on level 0 first (Tom: "always tet additions on full detail firstp ls").

- [x] Tom: "can we get some subsurface or transluceny on the taillights". The lens plastic passes light: a long path through it gives a deeper colour, a soft glow in the lens colour lies round each highlight, and light from behind comes out at a thin edge. It is a small addition to the car's own lamp materials in the working copy of `car.ts`. It is not in the repo, so the Shader bench chat has no report yet.
- [x] Tom: "the taillights are bulbuous in surface". The lens cover stands 1.2 mm proud with a 10 mm shoulder (was 4.5 mm and 28 mm).
- [x] Tom: "pls find photos of a BC tag and clean up pls". The short plate is drawn after a photo of a real plate: a pressed rim, the motto in a pale blue serif, tall narrow dark blue characters with a pressed edge, a waving flag with a sun and waves, two bolts at the top and two slots at the bottom. The picture is 1220 by 608.
- [x] Tom: "self shadowing would be nice in the viewer". The viewer's key lamp has a 4096 shadow map that follows the car. Clear parts cast no shadow. Viewer only.
- [x] Tom: "we wanna do full X Y z and ortho views per LoD at full res". A Blender step renders six orthographic views of each level at 1333 pixels per metre, in a paint look and a stripe look. 36 pictures and 6 sheets, outside the repo.
- [ ] Sunroof: the panel stands tilted, 38 mm open at its rear edge. Tom finds it strange. It waits for his word.
- [ ] Level faults from the views: wheel arch lips stand apart from the fenders at levels 1 and 2; the sunroof frame has cut corners at level 2; the lid seam corner above the lamp is jagged at level 2; the fuel door outline breaks at level 2.
- [ ] "pull this out to its separate thing": waits for Tom's answer on what and where.

Checks: all levels have 0 open edges and 0 over-full edges. Test page: 452,682, 165,652 and 71,102 triangles. No console errors at all three levels. The working copy passes the type check. Not checked: a real phone; a lit reverse lamp and indicators with the new lens light; Transit hub's light wrapper with the new lens light.

## 2026-12-26, late afternoon: belt trim and door panels

Tom: "the far end towards the rear of the vehicle, the bottom silver trim around the passenger windows is still curving downwards. This is a crease that you still haven't fixed." And: "interior cladding doesnt match outside geomtry -- bootom trim angles up way too much". And: "we'd like to clean up the door handles too please". And: "we also really need to clean up the LODs."

- [x] Belt trim under the rear windows: one straight line, parallel to the glass (panels.py straight_belt, frames.py Zb). The traced line sagged 11.5 mm at its rear end.
- [x] Paint beside the lower corner of the small window: a thin plate fairs the bump that the pillar fill left.
- [x] Interior door panels: the roll at the glass follows the belt line outside (cabin.py card, belt_).
- [x] Checked at level 0 first, then levels 1 and 2. 0 open edges, no console errors. 452,818 / 165,664 / 71,082 triangles.
- [ ] Windshield from the front left: Tom marked the far half and the inner mirror. Cause not confirmed. The far door glass shows as a flat dark slab through two panes.
- [ ] Door handles: the hollow is a black outline with a bar. A real hollow and flap from Blender is not started.
- [ ] Level clean-up: arch lips, sunroof frame, lid seam corner, fuel door line, door seam at level 2.

## 2026-12-26, 15:30: chrome corner and a hand-over package

Tom: "clean up the curve" (the chrome corner at the lower rear of the small side window). And: "Give me a full package I can submit to GPT -- ensure it can find hte reference images -- as well as osme of the images that I have shared in the chat".

- [x] The strip over the doors takes more rings in a tight corner (frames.py bar, turn). The corner had three rings and read as a chamfer.
- [x] The panel edge at that corner is sharp (panels.py, after lining). Smooth shading across the edge wall gave a bright streak beside the strip.
- [x] Checked at level 0 first, then levels 1 and 2. 0 open edges, no console errors. 452,338 / 165,664 / 71,118 triangles.
- [x] Hand-over package for another model: a note, 39 own photos, 38 marked screenshots, a numbered contact sheet, links, level views, builders, the Blender file, the viewer code. It stays in the notes folder, outside the repository. Local paths and photo metadata are taken out.

## 2026-12-26, 15:45: model committed

Tom: "Let's commit all here."

- [x] tools/compact-sedan/ holds the current Blender file and builders (commit 976466bac), with a new views step.
- [ ] The module code (car.ts, meshwork.ts, sizes.ts, the compact*.ts files) is not in shared/vehicles/. The working copy is behind main in sizes.ts and car.ts, and the toys would need the mesh data too. It is the first step of stimming-dn97.
