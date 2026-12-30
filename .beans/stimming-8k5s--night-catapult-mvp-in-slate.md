---
# stimming-8k5s
title: 'Night catapult: MVP in Slate'
status: in-progress
type: feature
priority: normal
tags:
    - toy:catapult
created_at: 2026-12-07T01:16:18Z
updated_at: 2026-12-24T20:27:30Z
parent: stimming-p0bu
---

Idea 220, group C. Stack type: Compute (three.js 0.186.1 WebGPU, TSL). Id: catapult. Plan: docs/plans/catapult.md.

A carrier deck at night in a swell. The jet runs up on the bow catapult with the afterburner lit, then the catapult throws it off the bow. Kept apart from Jet hover (366) and Apron at night (219).

Tom, 2026-12-06: ship the carrier model, compressed ("Ship it, compressed"); gltf-transform via npx ("Yes, use it"); block out first with Jet hover's exhaust as it is now ("block ou with what we have on jet exhaust now").

## Checklist

- [x] Step 1: blockout (Tom, 2026-12-06: "Commit it"). Carrier model, grey jet on the bow catapult, Jet hover's exhaust, flat sea, ship motion, fixed camera, hold and launch. Tom judges the shot and the beat.
- [ ] Tom's shape: the moment, the camera, the hand
- [ ] Step 2: steam on the catapult track (Tom, 2026-12-06: "Steam on the track"). Built in catapult/src/main.ts and committed 2026-12-07 (e79f71b72; Tom: "commit everything"). The haze clears from 3 s after the shot (2026-12-24; Tom: "Clear the steam haze"). Open: Tom's verdict, frame rate unmeasured.
- [ ] Step 3 onward: from Tom's verdict

- [ ] Favicon: shared/favicons/catapult.png gives a 404. It needs a menu icon first (none yet); then Tom runs tools/favicons.mjs.

- [x] Step 3: the Su-57 on the catapult (Tom, 2026-12-24: "we'll use the su 57"). catapult/su57.glb is a copy of Jet hover's model, gear down. Tom looks.

- [x] Dev camera (Tom, 2026-12-24: "Can we pls get dev camera"; "Yes, free drag camera"). Under ?dev: Free camera toggle, drag turns, Shift and drag slides, wheel moves along the view; Copy view JSON; Reset. Values do not persist.

- [x] Navigation lights (Tom, 2026-12-24: "Lets get nav lights o nthis ship -- webgpu this"). catapult/src/navlights.ts: masthead, port, starboard, stern and mast top, each a sprite with a TSL material and its sector. Tom looks.

- [x] Deck edge lights (Tom, 2026-12-24: "Add deck lights"). 86 dim blue lamps round the flight deck, one instanced sprite, in catapult/src/navlights.ts. Tom looks.

- [x] Catapult track lights (Tom, 2026-12-24: "Catapult track lights"). 46 small warm white lamps, in pairs every 4 m beside the slot, one instanced sprite, in catapult/src/navlights.ts. The deck plate by the track stands at y 1.28 on the model. Tom looks.

- [x] Edge lamps lifted (Tom, 2026-12-24: "Lift edge lamps"). The lamps follow the deck plate outline, measured on the model, at y 1.38. The track lights end at the plate end.

- [x] Camera cuts (Tom, 2026-12-24: "we want some villeneuvian / ac8 ish camera cuts on the plane"). catapult/src/cuts.ts: seven fixed frames; a rest order, a hold order and a shot order; Dev rows Camera cuts and Next cut. Open: Tom judges the frames, the order and the hold times.

- [x] Ship frames in the cuts (Tom, 2026-12-24: "the cuts are of the ship more so than just the flight dec k"). Five frames: abeam, bow from the sea, island from the deck, stern quarter, from high. Open: the hull is almost black in them.

- [x] Hull light (Tom, 2026-12-24: "Light the hull"). Each ship frame has a key value: a gain of 4 to 6 on the moon and the sky light. The jet frames keep gain 1. The stern quarter frame moved to the port side, where the moon falls.

- [x] Ship name off the island (Tom, 2026-12-24: "les take uss enterprise off of there"). The name is painted out of texture image 4 in catapult/carrier.glb, in place; the file size is the same. The number 65 stays.

- [x] Number 65 off the ship (Tom, 2026-12-24: "Remove the 65"). Island: painted out of texture images 4 (colour) and 5 (normal) in catapult/carrier.glb, in place; the file size is the same. Deck: the number is 91 flat triangles of Object_11 on the bow; dropDeckNumber in src/main.ts drops them at load.
