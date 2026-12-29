---
# stimming-ay6n
title: 'Toy: Jet hover'
status: in-progress
type: feature
priority: normal
tags:
    - toy:jethover
created_at: 2026-11-17T22:24:06Z
updated_at: 2026-12-14T20:11:58Z
parent: stimming-oh7b
---


Idea 366 in docs/toy-ideas.md, group C. Tom added it on 2026-11-17.

A VTOL jet hovers on its turbofan engines with the afterburner lit. The exhaust is the show: heat glow, smoke, heat distortion and haze against the background. The interaction is open. Working name only; Tom sets the name.

Tom chose the VTOL craft over a jet engine on a plinth (a diorama model). Tom, 2026-11-17.

Size: XXL. Tom, 2026-11-17. Not in the S to M batch.

Near ideas, kept apart: Night catapult (220, a carrier deck launch), Drone (drone/).

Batch 3 MVP: one hero moment, the hover, at high fidelity. Plan: docs/plans/jethover.md.

## Defaults chosen (Tom's open question: 3D or flat, and the presentation)

- 3D, three.js 0.186.1 WebGPU (Compute type) since 2026-11-23. A fixed long-lens shot from 150 m at eye height, after Villeneuve. Heat shimmer needs depth.
- Blue hour on a wet apron; three far ranges in haze and far lights for the shimmer to bend.
- A generic twin-nozzle VTOL, plain dark grey, no markings or real shapes (hard rule 11).
- The hand: throttle. Hold or Space for full reheat; drag to drift and yaw; click for a blip. Slider: Throttle (the hover setting).
- Sound follows the throttle and fades after the spool-down; muted by default.

## Checklist

- [x] Development plan in docs/plans/jethover.md
- [x] Blockout on the stage, screenshot 1280 x 800
- [x] Build: craft, plumes, pad, spray, heat pass, bloom, grade
- [x] Interaction and frame loop
- [x] Sound: whine, roar, crackle
- [x] Bar v3
- [x] Icon round jethover-1, emblems, intro emblem
- [x] Lab entry: toys.json, menu tile and hook
- [x] QA Q1 to Q10 at 1280 px and 375 px
- [x] Toy doc docs/toys/jethover.md
- [x] Fidelity pass on steam, smoke and heat haze: K3 (Fire's volume fluid) ported to WebGL2 in jethover/fluid.js (Tom, 2026-11-22: "consult the fire toy fire shader"); replaced on 2026-11-23 by jethover/gas.js
- [x] WebGPU move: three.js 0.186.1, Fire's fluid and volume copied into jethover/gas.js for steam and exhaust (Tom, 2026-11-23: "truster will become webgpu", "fire shader for smoke and exhaust")
- [x] Villeneuve shot: long lens from 150 m at eye height, far ranges in haze (Tom, 2026-11-23: "more villeneuveian the camera and positioning")
- [x] Slow billows: the gas clock at 0.55 of real time, a soft wall jet, more steam (Tom, 2026-11-23: "Slower, like Fire")
- [x] Billows from the jet: the exhaust smokes the floor and spreads out as a thin sheet that rolls into billows (Tom, 2026-11-23: "the billows also come form the jet")
- [x] Time of day: Dawn, Day, Dusk, Night from the Bar, eased by dayClock (Tom, 2026-11-23: "lets add ToD -- 4 times of day")
- [x] Tight lens beside the wide shot (L): the plumes against the far country, the bend scaled to the zoom (Tom, 2026-11-23: "Yes, tight lens")
- [x] Exhaust: a fine second copy of Fire's gas pumps out of the nozzles through Fire's emitter; the pad glow capped so smoke stops glowing white (Tom, 2026-11-23: "needs to pump OUT of the jet engines", "the smoke glows white")
- [x] Photo-real backdrop in place of the drawn ranges: the Cadiz Wilderness plate, public domain, graded per time of day (Tom, 2026-11-23: "photo real backdrop here", "Photo plate")
- [x] Smoke billowing down, visible and blended (Tom, 2026-11-23): denser exhaust smoke with strong swirl, shaded from above, dims the scene behind it; billows soft at half size
- [x] Dev sheet (?dev) for heat haze, gas and look; the heat sum is blurred before the bend, so the shimmer refracts smoothly instead of pixel by pixel (Tom, 2026-11-23: "open up dev mode", "very pixelated vs smooth and refracted")
- [ ] Craft model fidelity (Tom, 2026-11-22: "low fi blockout"); not started
- [ ] Blockout, signed off by Tom
- [ ] Tom's sign-off

## QA (2026-11-22)

Headless Chromium, ANGLE GL, on Tom's PC. Captures in docs/qa/jethover/ (01 blockout to 10 Lab tile hover).

- Q1 to Q9 pass: console clean; 30 fps while drifting; 0 frames in 2 s at 65 s idle, when hidden, and in reduced motion once settled; 2 bar controls, 4 How rows; Space reheat; the audio context suspends after release.
- Q10 frame times during hold and drag: 16.7 ms median, 16.7 ms p90 (vsync bound).

- [x] Craft hidden; the emitter follows the pointer from 2 m to 14 m and stays put (Tom, 2026-11-23: "let's take the jet out for a bit -- and just have the emitter movable higher in the sky too")
- [ ] Exhaust pass, docs/plans/jethover.md: guide flow, soot, dry ground, no background haze (Tom, 2026-11-23; first try rejected)

- [x] Heat distortion from a 2D heat sim in the nozzle plane, after Schlieren candle (Tom, 2026-11-23: "heat distortion (kind of like the chemical candle toy)"): jethover/heat2d.js

- [x] Dev: Fluid and Soot rows, Show layer view (heat red, soot green); soot in the 2D plane glows hot and turns black as it cools (Tom, 2026-11-23: "can we get some controls for the fluid smoke etc?")

- [x] Low-fi Dev panel (devpanel.js) in place of the Dev sheet; the hot air at real time with a fast flicker (Tom, 2026-11-23: "low fi pop over", "far more fast and less gel like")

- [x] Dry ground in place of the wet mirror (Tom, 2026-11-23: "it is not floating above water")

- [x] No hard walls on the 2D plane; cooled soot dark; Exhaust reach on Dev, 3 m (Tom, 2026-11-23: "whats up wth the blending here", "DONT NEED TO reach the floor")

- [x] Soot from Fire's smoke shader in the exhaust gas; the flat 2D soot is gone (Tom, 2026-11-23: "the soot should be the fire smoke shader")

- [x] Thick black soot: the exhaust smoke darkens what lies behind it, as Fire's shadow pass does (Tom, 2026-11-23: "THE FIRE TOY HAS THICK SMOKE")

- [x] Soot at the tail of the reach, slower and thicker; fluted-glass core and outward heat cells; flicker smooth at edges; feathered cone (Tom, 2026-11-23)

- [x] Bench: one taper joins the layers. The soot grows out of the flame's own width, fades in down the lower flame and opens below the tail; Dev: Soot, Taper (Tom, 2026-11-30: "the layers are not tapered together"). Tom's verdict is open.

- [x] Bench: fine soot from the nozzle, close round the cone (Tom, 2026-11-30: "a lot finer and more detailed", "doesnt protrude as far", "comes from the nozzle almost", "blends with the fire cone"). Tom's verdict is open.

- [x] Bench: flame and soot from one Fire sim; the heat haze from the gas's own heat; the drawn cone off by default (Tom, 2026-11-30: "can this be done in the fire fluid sim", "the heat haze should follow the fluid as well"). Tom: "THIS IS ALMOST like it"; performance still open.

- [x] Bench: the Cone rows shape the fluid: Length, Nozzle radius, Spread, Tail feather, Brightness, Turbulence, Flow speed, Motion (Tom, 2026-11-30: "can we have the fluid shader follow the cone settings"). Diamonds acts on the drawn cone only.

- [x] Bench: a Stage chooser, top right: 1 Wide soot, 4 Fire sim, 5 Fire sim + Cone rows (Tom, 2026-11-30: "allow me to select from them", "1 4 and 5"). Stages 1 and 4 are copies from git in jethover/stages/; remove them when Tom picks one.

- [x] Bench: better resolution. A tight gas box (5 x 11 x 5 m) follows the nozzle sideways; cells 0.15, 0.1, 0.075 m (Tom, 2026-11-30: "can we get better resolution")
- [ ] Bench: shock diamonds in the fluid flame (Tom, 2026-11-30: "also diamonds")
- [ ] Bench: better translucency (Tom, 2026-11-30)
- [x] Toy: the stage 5 exhaust on the jet, the craft shown again, the haze from the exhaust gas; first cut, untuned (Tom, 2026-11-30: "can we integrate it with the jet")

- [x] Bench: the stage 5 look Tom approved by screenshot is the default: throttle 1, length 3.8 m, nozzle radius 0.8, spread 0, feather 0.45, diamonds 5, turbulence 0.5, flow speed 3, soot amount 2.45, lifetime 1.5, high, sky (Tom, 2026-11-30: "THE SCREENSHOT ABOVE IS WHAT WE DO WANT"). A clear-flame rework was tried and dropped (Tom: "nope doesnt really work").

- [x] Toy: the bench's Exhaust and Soot rows on the Dev panel; the rows of the 2D heat plane removed (Tom, 2026-11-30: "can we get the controls from the lab for the jet too")
- [x] Craft model: detail on the drawn craft, first pass: two-tone paint with panel lines and wear, intake trunks, canopy sill and bow, dorsal spine, engine fairings and tail cones, pitot, gear with oleos, braces, hubs and doors, a landing light, wingtip rails and stores, wing tanks, nozzle rings, fan duct, formation strips, tail light (Tom, 2026-11-30: "spruce up the jet model", "Detail the drawn one"). Tom's verdict is open.

- [x] Second vehicle: a huge carryall with four big, filthy thrusters; Vehicle (V) on the Bar; four jet slots through gas, apron and lamps (Tom, 2026-11-30: "add new vehicle -- huge carryall with 4 filthy and big thrusters"). Tom's verdict is open.

- [x] The first exhaust, the drawn plume ribbon, blended over the fluid flame; Dev: First plume (Tom, 2026-11-30: "can we get our very first jet exhaust effect in here too? can we blend that with what we currently have")

- [x] The toy's Dev defaults are Tom's bench values (Tom, 2026-11-30: "lab defaults")

## Push to high quality (Tom picked Jet hover, 2026-12-06)

Baseline, in-app pane at 1024 x 768 on Tom's Mac, GPU time per frame (both gas steps and the render, timed to queue done):

| Vehicle | High (ratio 2) | Rung 1 (ratio 1.5) | Rung 3 |
|---|---|---|---|
| Jet | 20 to 22 ms | 14 ms | 10 to 11 ms |
| Carryall | 12.4 ms | | 10.5 ms |

The render is most of it (jet 17.7 ms; gas 4.9 ms, exhaust gas 2.4 ms).
Fault: the drift loop runs at 30 fps and feeds every frame to the detail driver, so the toy steps down to rung 3 after about 15 s idle on any machine and never steps back up. Fruit slice feeds only lively frames.

- [x] Fix: feed only lively frames to the detail driver (Tom, 2026-12-06: "Yes, fix it"). Checked: 25 s of drift left rung 0; a hold still feeds the average
- [ ] Tom's verdicts on the five open items: craft pass 1, carryall, first-plume blend, bench exhaust on the jet, soot taper
- [x] Sunlight on the smoke: the rim light of the hour lights both gases, with a shadow march toward the sun; Dev: Gas, Sunlight, 2 by default; about 1 ms a frame (Tom, 2026-12-06: "receive lighting from the sun and tod etc")
- [x] Heat haze from the jet follows the fluid (Tom, 2026-12-06: "I'm talking about the heat haze coming from the jet. As it jets out, it would follow the pattern of the liquid"): the shimmer cells drift with the exhaust gas velocity; Dev Speed is a new row (hFlow). The pad gas's heat was tried and taken out: its cells pocked the whole frame. Tom to judge live
- [x] First plume width on Dev: the strip spans 4.5 nozzle radii each side, doubled on 2026-11-30 when it took the fluid's Nozzle radius (Tom, 2026-12-06: "do we have a setting for width?")
- [x] Dev panel grouped by what each row acts on; Show heat paints the live heat sum (Tom, 2026-12-06: "pls group and clean up crrent dev settings")
- [x] Thrust vectoring on the jet (Tom, 2026-12-06: "lets have a slight trust vectoring on the demo jet"): nozzles on pivots lean against the drift push, 8 degrees at most, with a 1.5 degree trim
- [x] Throttle sim on the climb: more flow speed and soot (Tom, 2026-12-06: "that should icnrease flow speed and soot amount"): power over hover (held throttle plus climb) runs the exhaust up to 1.4x faster with 2x soot; two half steps past 1.15x
- [ ] Craft pass 2
- [ ] Shock diamonds in the fluid flame
- [ ] Translucency
- [ ] Perf pass if needed; tidy stages/, heat2d.js and the doc's QA captures
- [ ] Sign-off items for Tom: icon, names, stage label, WebGPU-only line

- [x] Fluted glass ribs in the hot jet cores of the heat haze; Smoothing floors at 0.5 so the haze never turns to grain (Tom, 2026-12-06: "remember the fluted glass ribs in the core of the jet", "a very messy pixelated grainy mess"). Dev: Ribs, Rib width. Tom to judge live

- [x] Ribs only in the centre core, tapered, ending well above the pad; Dev: Rib length (Tom, 2026-12-06: "the fltues are only in the centre core of the jet -- and the taper and fan off realistically -- the pipes do not go to the bottom")
- [x] The exhaust smoke sat in a narrow corridor with visible box edges (Tom, 2026-12-06: "also narrow smoke sim corridor.."): the box is 13 m wide and its smoke fades in a round column. Tom to judge live, frame cost too
- [x] Bug: the pad gas box went black under a low hold (Tom, 2026-12-06: "smoke bug"). Cause: If nodes in the heat march, from the flow-haze commit; now a build-time choice

- [x] The jet's defaults are Tom's Dev values (Tom, 2026-12-06: "new defautl for jet")

- [x] The first plume's fade and colours stretch with Length (Tom, 2026-12-06: "not all length related things are syned")
- [x] Flight scene, step 1 (Tom, 2026-12-06: "can we get the jet to fly horizontally with thrusters in line with fuselage", "Separate scene"): third stop on the V key; level and side-on, gear up, nozzles aft, ground sliding, exhaust box aft, little soot, hold for the afterburner. Tom to judge
- [x] Flight scene, step 2 (Tom, 2026-12-06: "Trail and air"): an air stream of 10 to 17 m/s runs aft through the exhaust box; the box is 26 x 4 x 4 m, so the trail leaves the view. Tom to judge live
- [x] Flight scene, a far lens (Tom, 2026-12-06: "allow me to zoom out so i an see trail and whle afterhurner"): in flight the L key gives a frame 38 m across, with the eye 8 m aft, so the jet sits right of its trail. Tom to judge live
- [x] Dev rows moved to the bar's standard Dev popover (Tom, 2026-12-06: "clean up this toys controsl deve menu bring in standard style"); stored values kept
- [x] Jet shape defaults: Length 3, Nozzle radius 0.53, Spread 0, Tail feather 1 (Tom, 2026-12-06: "new defaults for jet"); Dev has a Copy JSON button (Tom: "alow json export from dve menu")
- [x] The carryall takes the jet's defaults, but for its Nozzle radius; its Dev key is now dev4c (Tom, 2026-12-06: "get the jey defaults to the carry-all")
- [x] The V key swaps the vehicle in place, with no reload (Tom, 2026-12-06: "not require the toy to have to reload")
- [x] Carryall redesign, step 1 (Tom, 2026-12-06: "Whole silhouette", "Flying crane"): truss spine, nose cab, gull outriggers with four pods, a container hung on cables; nozzles 20 x 19 m apart. Tom to judge live
- [x] Carryall redrawn again (Tom, 2026-12-06: a carryall "with ducted jets", "far more soot", "dirty massive engines"): my own design, a broad hull, a belly load, four massive ducts on trunnions; heavy soot defaults; Dev keys dev5c and dev5cf. The flying crane is gone. Tom to judge live
- [x] Carryall level flight, scene carryfly (Tom: "we weant a horizontal flight mode for tis one"); V order: jet, flight, carryall, carry flight. Its far lens was not checked
- [ ] Carryall, next if wanted: detail pass
- [ ] Performance pass before more flight work (Tom, 2026-12-06: "focus on performance before we continue")
  - Baseline, hover scene, held, 1296 x 1228, rung 2: about 25 ms a frame. Marches: pad smoke 4 to 5 ms, exhaust smoke 3.5 to 5, exhaust heat 2 to 4, pad heat 0 to 2. Scene and post 3 ms. Pad fluid step 3 to 7 ms, exhaust fluid 2.5 ms
  - [x] Cut 2 (Tom: "Cut 2 next"): pad fluid grid 96 x 48 x 96 for 112 x 56 x 112. Gain not measured (hidden pane). Tom to judge live
  - [ ] Cut 1: heat marches at fewer steps; they are 36 and 32 now, so about 1 ms
  - [x] Cut 3, done another way (Tom: "go to cut 3"): the marches step only inside their boxes (BoxMarch). three's march spent most steps in the 150 m of air before the box. Steps: pad 72 to 16, exhaust 64 to 14; heat half of each. Gain not measured (hidden pane). Tom to judge live
  - [ ] One march for smoke and heat: still open, if more is needed
- [ ] Flight scene, next: shock diamonds in the afterburner, flight sound, speed feel

- [x] Controls clean-up (Tom, 2026-12-06: "pls clean up the controls here"): Throttle slider 0.2 to 1 replaces press and Reheat; V picks the craft, F the hover or flight, M Move on or off; a drag moves the craft when Move is on
- [x] Flight, longer trail (Tom: "zoom out moor", "respond to the aircarfts changes in altitude"): box 56 m longer, 800,000 cells; far lens 75 m (jet), 150 m (carryall); the trail lags on climbs and dives. Frame time not measured; Tom to judge live
- [x] Carryall flight: ducts 45 degrees down from aft (Tom: "angled halfway down from full left"); the jet's exhaust on the carryall, only the radius differs (Tom: "pls put the jet's there")

- [x] Dev readout, group Frame: frame time in ms and the quality rung (Tom, 2026-12-06: "Yes, add readout"). Flight frame time could not be measured from the hidden pane; Tom to read it live
- [x] Flight frame time: Tom judged it live (2026-12-06: "Flight is smooth"); the 800,000-cell box stays

- [x] Bomber, a third craft (Tom, 2026-12-06: "a new plane -- type of scary strategic bomber", "multiple big engines having sooty large cone exhausts"): own design, swing wings swept back, four fixed nozzles, flight only, V cycles jet, carryall, bomber. Pass 1; Tom to judge the model and the soot cones live
- [x] Afterburner shock diamonds in flight (Tom, 2026-12-06: "Yes, diamonds"): the drawn plume's beads, brighter on a dimmer body, flight only (fx.js U.dia). Seen on the jet at full throttle, day and night. The fluid's own diamonds stay hidden under the strip and the soot. Not checked: carryall, bomber

- [x] Bomber takes the jet's exhaust; only the radius differs (Tom, 2026-12-06: "can we get the same jets as the JET")

- [x] Flight defaults for every craft are Tom's Dev values for the jet in flight (2026-12-06: "the exhaust efects we have for our small jet -- brign them to the bomber and the carryall"): Length 20, Soot 3.65, Darkness 0.54, Lifetime 10, Speed 1.75, Hot glow 2.05, Lamp light 10

- [x] Flight: longer trails and a wider drag range, both by the craft's distance (Tom, 2026-12-06: "can we have longer msoke trails", "allow me to mvoe the aircraft a little more"): box 56 m x distK long, range x distK, big craft climb slower; carryall and bomber boxes take 1,200,000 cells. Frame time not measured; the trail's lag on a climb is slight in my check. Tom to judge live

- [x] Flight: the craft answers the drag in about a second, reaches 1.5 times further, and pitches with the climb (Tom, 2026-12-06: "mae the plane far more responsive and movable"). The slow climb of big craft is gone

- [x] Top view, button Top and key T (Tom, 2026-12-06: "can we get a top down view here too"): the eye looks straight down from the side eye's distance; hover and flight, both lenses. Seen on the jet in flight by day. Not checked: hover, carryall, bomber, night
