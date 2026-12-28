---
# stimming-k6rq
title: 'Deep dive: how to simulate a stock 1.6 four-cylinder with VTEC'
status: in-progress
type: task
priority: deferred
created_at: 2026-12-28T03:01:34Z
updated_at: 2026-12-28T22:26:13Z
parent: stimming-sykg
---

Question: which method gives a convincing engine in the browser, at what cost?

- [ ] Collect the facts of the stock engine from sources: bore, stroke, firing order, idle, red line, the engine speed where VTEC changes over, valve timing on both cam profiles, intake and exhaust lengths
- [ ] Compare methods: pulses per cylinder into pipe models, a gas model per cylinder, and layered grains
- [ ] Decide where it runs: an AudioWorklet, with or without WebAssembly
- [ ] Measure the cost of a small test on a slow machine
- [ ] Propose one method to Tom, with a short listening test

## Progress 2026-12-28

Tom, 2026-12-28: "cant we pull the github you linked earlier". So the test uses Engine Simulator itself (ange-yaghi/engine-sim, MIT), not a model of our own.

- The core builds on macOS with clang, without its window, Boost or the script language. Three small compiler fixes. The copy is in `.superpowers/engine-sim-src/` (git-ignored).
- `build/acura.cpp` sets it up as a D16Y8: 75 x 90 mm, 9.6:1, firing order 1-3-4-2, VTEC on the intake side only, change-over at 5600 rpm, red line 7000 rpm from the dashboard photos.
- On its dyno: 127 hp at 6600 rpm and 144 Nm at 5500 rpm. Sources give 127 hp and 107 lb-ft (145 Nm).
- Estimates: cam lift and duration, port flow, pipe lengths, flywheel, spark curve. Burn efficiency was tuned to reach the stock power.
- The exhaust colour is the project's own `mild_exhaust` recording, the one its Honda VTEC example uses. It has exhaust sound only: no intake, block or cabin.
- Cost: about 19 s of one core for 37 s of sound at 20 kHz. No browser build yet.
- Test file: `.superpowers/engine-sim-src/build/acura-engine-test.wav`. Tom has not judged it yet.

## Test 2, 2026-12-28

Tom on test 1: "Sounds like a raspy civic alright -- but my pipes dont sound like that -- and we want a more stock sound to it -- also in first -- theres' a notable "whine" sound -- goes away in second -- all honda manuals I have driven had this".

- Cause of the rasp: the borrowed setup splits the exhaust in two and makes the four cylinders unequal. Tones at half engine orders sat 5 dB under the main tone near 6400 rpm. One joined exhaust and near-equal cylinders put them more than 20 dB under.
- Exhaust colour: a modelled converter, resonator and two-chamber muffler, mixed with the filtered `mild_exhaust` recording.
- First gear whine: tooth contact of the 3.25:1 pair, taken as 12 and 39 teeth (from the ratio, not confirmed). Pitch follows road speed, level follows load. It stops when first gear is left. `gears.mjs` adds it; Engine Simulator has no gear sound.
- Dyno with this exhaust: 126 hp at 6600 rpm.
- File: `.superpowers/engine-sim-src/build/acura-engine-test-2.wav`. Tom has not judged it yet.

## Test 3, the slider page, 2026-12-28

Tom: "Tune by ear", "we have one exhaust -- we ahve a cone air intake -- that whine sounds pretty fucken bad". So his car is stock apart from a cone intake.

- `.superpowers/engine-sim-src/build/engine-tuner.html`: one file, no server. Live sliders for exhaust, cone intake and first gear whine; Copy gives the settings as text.
- Exhaust: Engine Simulator pulses, one pipe. Rasp starts at 0.
- Cone intake: the gas model in `.superpowers/acura-engine/engine.mjs` on the same drive, with the air box and snorkel removed. Engine Simulator has no intake sound.
- Whine rebuilt: uneven teeth, small speed wobble, and a ringing gearbox body. It starts 10 dB quieter than in test 2.
- Checked in the app pane: it plays, loops, and every slider changes the output except the small ones on the whine, which need the First part to hear. Tom sets the values.

## Live in the studio, 2026-12-28

Tom: "surely we can procedurally modulate audio to make this more convincing", "the car sounds wayyy too sporty tho", "can you attach the effect to the driving in the studio while you doctor out the rest".

- Open `http://localhost:8000/.superpowers/engine-live/studio.html`. It loads the newest studio build and adds `engine-sound.js`. The studio file is not changed.
- The sound runs live in an AudioWorklet: the gas model of `.superpowers/acura-engine`, not Engine Simulator itself, which has no browser build. It reads `window.lab.D`: engine speed, gas, gear, road speed. Cost: about 15 % of one core on this Mac.
- Modulation: air noise on the pulses and time jitter (both from Engine Simulator), steeper pulse fronts under load, filters that open with load, and a whine that the engine pulses push. Stereo cabin.
- Calmer: muffled stock response, 420 Hz, no rasp, quiet on lift-off, and the gas key presses the pedal lightly.
- To install for good: put `<script src="engine-sound.js"></script>` before `</body>` in the studio build. Not done.
- Rebuild: `node refs.mjs && node build.mjs` in `.superpowers/engine-live/`.

## Clear sound, cabin as a switch, 2026-12-28

Tom: "the stereo cabin sound ff must be toggleable -- pls get ful lclarity (it sounds muffled like its heard from behind a wall.. )".

- Cause: three treble cuts in a row (the exhaust response, a double low-pass at 420 Hz, the cabin low-pass).
- Now the clear part of each pulse goes past the muffler (`Clarity`), the cuts are open, and the sound at 1.6 to 3 kHz is about 25 to 30 dB higher against the main note.
- `Cabin` has its own On and Off button, off at the start. It holds the echo and the muffle.
- Tom set the cone to -15 dB; that is now the start value.

## Front and rear, 2026-12-28

Tom: "can they be split and in and out'ed as the camera rotates?", "like the rattleing of the cams we hear when close to the hood", "the exhaust and what not when we're at the exhaust".

- Front of the car: engine block, cams, cone, gear whine. Rear: exhaust. The body shades the end that points away from the camera.
- `Follow the camera` group: front to rear, left to right, distance. It reads `lab.camera` and the pose of the car.
- Cams: a tick for each of the 16 valves as it lands, each with its own gap, through a ringing valve cover. Block: the pressure change in the cylinders through dull metal modes.
- Measured for the ear at idle: at the hood the cams are 23 dB over the exhaust; at the tailpipe the exhaust is 32 dB over the cams.
- Tom switched the cone off in his saved settings.

## The real car, in Tom's words, 2026-12-28

Tom: "like a stock vehicle in a lot of ways. It has the cone air intake, but you don't really hear it. I don't know if the VTEC works that well ... from the inside, it sounds like a pretty demure vehicle. From the outside, at the front, you hear the soft rattle of the engine ... pretty gentle ... the exhaust ... it's maybe not muffled, but it's a little dull. It's low ... In second gear, it may sound regular too. But ... very high gear on second gear and then all of a sudden go to third or to fourth, this really deep bellowing, almost as if it's a tuner ... up to like fifth gear kind of, but it never really rasps very much."
Then: "no keep vtec in there", "the first gear whine i also dont hear anymore", "have z be only 50% pedal strenght ... like W".

- Exhaust: low and dull, little edge. `Bellow, 3rd up`: two wide pipe resonances near 92 and 184 Hz, opened by load in gears 3 to 5. Fourth is 5.6 dB louder than second at 2900 rpm.
- Inside: the cabin group works only in the driver view, quieter and duller. Outside nothing muffles.
- VTEC stays on; its change is now audible, about 3 dB for the ear. The cone starts off.
- Whine: the camera shade of the hood hid it. It now has its own place under the floor.
- Z is half gas, in the add-on only. It no longer shifts down; keys 1 to 5 and X stay.

- The driving panel has an rpm number beside the rev bar. Tom: "I can recognise the sounds as they sort of happen between rpm ranges".

## Driving view in the Studio style, and the bellow, 2026-12-28

Tom: "clean up the driving studio and bring it in theme with the rest of the studio", "There is a lot of raspiness", the whine: "You only really hear that from the inside or when you're by the engine ... way too fierce ... it just kind of like softly goes out when you go into second", the bellow: "It goes ow, a o a ... a sound that opens in an open state, then sort of closes a little bit more as we burst through the RPM. The exhaust becomes loudest, and as it tapers and stabilizes, it opens up again".

- `ride.js`: the driving view uses copies of the Studio's own rules. Light by day, dark at night. The old panel stays hidden in the page and does the work.
- Bellow: two moving mouth tones (open 420 and 820 Hz, closed 170 and 370 Hz) that follow engine speed and how fast it rises. Loudest near 3300 rpm (`Bellow at`): 8 dB over 2480 rpm and 10 dB over 4400 rpm in fourth.
- Whine: 24 dB under the rest from behind, fades over about a second into second gear.
- All start values are new; older saved settings are not used.

- Tom: "the bellow is deep and loud but also not raspy fyi". Bellow lowered (body 86 Hz, mouth 310/560 Hz open, 135/270 Hz closed), two steep cuts at 560 Hz. In fourth from 3000 to 3900 rpm: 2 to 3 dB louder, and 10 to 13 dB less sound between 600 and 1500 Hz.
