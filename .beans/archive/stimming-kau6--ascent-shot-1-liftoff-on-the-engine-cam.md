---
# stimming-kau6
title: 'Ascent shot 1: liftoff on the engine cam'
status: completed
type: task
priority: normal
tags:
    - toy:ascent
created_at: 2026-11-15T05:51:41Z
updated_at: 2026-12-14T20:13:42Z
parent: stimming-ng4g
---


Phase 2, hero shot 1 of docs/plans/ascent.md: the engine cam at liftoff. The flight starts on the pad at ignition. Below: the pad, its flame trench and floodlights, the tower sliding past, steam rolling out over the marsh, the lagoon catching the flame. The pad layout follows docs/plans/ascent-launch.md section 4.

## Checklist
- [x] Flight time is mission time: ignition at T-3, liftoff at T 0
- [x] Ground near the pad: marsh, channels, lagoon, flats, as in Ten seconds (first pass)
- [x] Pad, trench, tower, floodlights (first pass)
- [x] Steam and smoke rolling out: a raymarched volume (ascent/steam.js), lit by the flame with self-shadow; about 3 ms on High
- [x] Light: flame on the ground and the cloud, dawn sky, exposure
- [x] Polish (Tom, 2026-11-14): water near black with mirrored highlights, propellant spheres, water tower, lightning masts, sheds, sodium lamps, road lights
- [x] Stills to Tom; signed off (Tom, 2026-11-14)

## Summary of Changes
Ascent starts on the pad at ignition. ascent/pad.js lays out the ground as in Ten seconds and adds the deck, trench, tower, floodlights, tanks, water tower, masts, sheds and lit road. ascent/steam.js raymarches the liftoff steam, lit by the flame with self-shadow. Signed off by Tom.
