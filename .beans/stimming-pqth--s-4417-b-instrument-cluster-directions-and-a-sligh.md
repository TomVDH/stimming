---
# stimming-pqth
title: 'S 4417 b: instrument cluster directions and a slightly deeper descent'
status: in-progress
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-27T07:18:02Z
updated_at: 2026-12-28T00:28:10Z
parent: stimming-xznd
---

Tom, 2026-12-27: "theres an instrument clsuter id like to redesign -- I'd like to slightly deepen the descent experience". Proposal only. Build nothing until Tom picks.

- [x] Two or three clearly different directions: place, readings, failure with depth, font family and weight
- [x] Up to five small ways to deepen the descent with what the toy has
- [ ] Tom picks

## Directions, 27 December

Page: http://localhost:8000/docs/plans/gasgiant-instruments.html (keys 1 to 3, left and right for the depth). Drawn over real stills of the cabin, with the present display taken out.

1. Three dials, right of the glass. B612 Regular.
2. Scale over the window, along the upper sill. Iosevka Term Slab Medium.
3. Paper recorder, right of the glass: the sleeper's pulse and the hull pressure. Iosevka Charon Regular and Medium.

## Small ways to deepen the descent

1. The fall slows in the last 40 km as the gas thickens, so the end lasts longer.
2. After each buckle the pod keeps a tilt of 1 to 2 degrees. It never levels again.
3. The sleeper's breath mists the lower glass early in the dive, and stops showing when the glass warms (Pane mist).
4. The last lit instrument is the only light in the cabin for some seconds between the cyclone and the first fire.
5. Under load the view creeps a few centimetres towards the glass (the lean that exists now).

NEXT: Tom picks a direction, and which of the five he wants.

## New directions, 27 December

Tom, 2026-12-27: "are paper dials etc SUITABLE for the fucking style and time period here?" and "Make more directiosn ffs". The three first directions are out: they belong to the 1950s and 60s, and the story is set in 2456. The page now holds six others, on stills with the new frame and cracks:

1. Glow in the ceramic
2. Dark under the glaze
3. Raised pins
4. Marks in the glass
5. Line round the window
6. Thrown from behind

All type is Iosevka Charon. NEXT: Tom picks.

## Marks in the glass, shortlisted

Tom, 2026-12-27: "marks in glass is a shortlsited -- we can do fkn better -- come on". New page: http://localhost:8000/docs/plans/gasgiant-marks.html, four versions:

1. The map that runs out: the storm in points, mapped to 470 km; the other pods' tracks stop at +98, -43 and -351 km (`LOSSES` in `world.ts`).
2. One point a heartbeat: four hairs, one a sleeper; three stop.
3. The glass shows its stress: bands of polarised light that crowd with the load and gather at crack tips.
4. Heartbeats and stress: 2 and 3 in one pane.

In 1, 2 and 4 the cracks leak the lamp's light and dim what lies below them. The bands are a drawn approximation, not a stress calculation. NEXT: Tom picks a version.

## Further directions, 27 December

Tom, 2026-12-27: "we need far more divergent directions here -- with the glass marks a fave so far -- we still havent discounted any eexcept for the paper dials and paper seismograph ahh thing".

Still alive, all drawn on stills, none built in the toy:

- http://localhost:8000/docs/plans/gasgiant-instruments.html: glow in the ceramic, dark under the glaze, raised pins, marks in the glass (first sketch), line round the window, thrown from behind, scale over the window (put back: Tom did not drop it).
- http://localhost:8000/docs/plans/gasgiant-marks.html, Tom's favourite so far: the map that runs out, one point a heartbeat, the glass shows its stress, heartbeats and stress.
- http://localhost:8000/docs/plans/gasgiant-further.html: floating drop, dust figures, vessels, breath on the glass, the level, four lights.

Out: three dials, paper recorder.

## Actual meters, 27 December

Tom, 2026-12-27: "Can we stick to actual meters and different layouts and tryotus of diegetic kind of instrumetns that can dramatically fail? there's a lot of conceptual bullshit here".

So the study now holds real meters with readings, in http://localhost:8000/docs/plans/gasgiant-meters.html. Six layouts, drawn on the stills at five depths, none built in the toy: column, row over the window, console below, round meters, unit on an arm, three tubes. Each one breaks in its own way. Type: B612 Bold and B612 Regular.

## Heavy meters, 27 December

Tom, 2026-12-27, on the six meters: "Lets have these to the left of the window or more in the corner -- maybe have the mreflect in the window from the other wall -- i like these better -- but they look not villeneuvian -- and generic".

http://localhost:8000/docs/plans/gasgiant-heavy.html: five solid meters, path traced into stills of the cabin, none built in the toy.

- Left of the window: blades, shafts. The resting view does not show the left wall. These use new stills turned 22 degrees left, which a drag reaches in the toy.
- Lower left corner, seen at rest: cast glass.
- Seen only as a reflection in the window: blades, figures.

Type: Iosevka Term Slab Medium, Iosevka Charon Light and Medium. gasgiant-instruments/still.html loads the toy without its display, for clean stills.

## Sleek meters and the sheet, 27 December

Tom, 2026-12-27: "Impressive -- I like blades and shafts -- fave them -- window reflectiosn also ok -- maybe iterations -- pls keep a sheet of all the ones we have". Then "We want 10 more -- we can include other ancilrarry meters". Then, on what came next: "You're going way too wonky. We need sleek, Villeneuvian. We need something that fits, like the slats and the shafts and the blades and on screen, on window kind of things".

- Every direction on one sheet: http://localhost:8000/docs/plans/gasgiant-sheet.html
- Favourites: blades, shafts.
- Ten sleek ones in their line, http://localhost:8000/docs/plans/gasgiant-heavy.html. Cut into the wall: fine slats, long slats, slit, twin shafts, steps. On the window: horizon, shafts in the window, hairlines, line at the edge, number in lines.
- Parked as too wonky: rods, drums, press, black well, wheel, and ten small meters (cones, crush plugs, reeds, pins, flow balls, level, breakers, seals, stays, vent flaps).

All are solid models lit live on the study page, over stills. None is in the toy and none moves.

## Blades, live on trial, 27 December

Tom picked Blades to build live first. It is in the cabin pass behind Dev > Instrument > Pressure meter, off by default: `gasgiant/src/blades.ts`. Preview > Blades break plays the failure.

- [x] Blades turn with pressure and temperature, bend, tear and drop
- [x] WebGPU and WebGL2, stored setting, default display unchanged
- [ ] Tom judges it live
- [ ] Then: the reflection from the wall behind, and what the alarm does with no red panel

## Shafts, cut into the frame, 27 December

Tom, 2026-12-27: "I would like the shafts integrated into the side of the frame vs in a block mounted on it". Dev > Instrument > Pressure meter > Shafts. Three slots in the left ceramic. The code for both meters is now `gasgiant/src/meter.ts`.

- [x] Shafts live, both backends, on wide and square stages
- [ ] Tom judges the shafts live

## Shafts on the right wall, failing in stages, 27 December

Tom, 2026-12-27: "Okay it looks good -- can we have them in the right sidewall instead? also I do not see them fail -- what other realsitic instrument can we come up with -- we also have to clean up the look and finish of the frame".

The break came only at 870 bar, about 4 s before the pod is crushed, so it was easy to miss. The shafts now start to fail at the master alarm at 409 km, and go one by one.

- [x] Shafts in the right wall, in the resting view
- [x] Failure in four stages
- [ ] Tom judges the stages
- [ ] Clean up the frame's finish: next, alone
- [ ] Tom picks from the other instruments
