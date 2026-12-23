---
# stimming-ixm3
title: 'Gas giant dive: the Scryer briefing panel and a Dev settings cleanup'
status: in-progress
type: task
priority: normal
created_at: 2026-12-23T01:10:45Z
updated_at: 2026-12-23T05:57:34Z
parent: stimming-xznd
---

Tom, 2026-12-22. A flat briefing panel at Orbit gives the premise: four pods, Scryer 1 to 4, a capital sentence, operators do not return, the search for a substance. We are Scryer 4.

- [x] Step 1: the text panel at Orbit (DOM). Hides on the first Sink, returns on Reset.
- [x] Step 2: two astronomy images of the planet through shared/probecam on WebGPU. Text only on WebGL2.
- [x] Dev rows for the images (look and band per image).
- [ ] Audit the Dev settings: check the unmeasured rows at the depths where they act.
- [x] Regroup the Dev settings. No row is removed: every value has a reader on WebGPU.
- [x] Update docs/toys/gasgiant.md and gasgiant/src/README.md.

## Dev audit, first pass (2026-12-22)

Static: all 58 Dev values have a reader, and no reader is WebGL2-only.
Live on WebGPU at -20 km (A/B stills, 96 x 64 mean difference, noise 2.3):
- Act: cabin, devPitch, cant, gi (weak), expo, gainMax, ms, amb, bounce, haze, rays, fxFrost, fxEntry, fxWet, fxHeat, fxNear, cracks, wet, dropScale, slipstream, near.
- No measured change, to check by eye: devYaw, reflection, slitSide, slitLight, slitAngle, slitWidth, slitOffset, fxWipe, fxIce, fxFog, fogK, rainRate, sprayRate, crosswind, rushK, cardK, rimK, sunEl, sunAz, pix, march, steps, bake.
- Not measured: twMode, twMix, flash, the timing rows, the module groups (flare, rushfog, smoke, film).

## Briefing, current form (2026-12-22)

A full-screen slide show without words, 30 s: six boards of stills that close in on the great storm (Tom: "full screen", "a non descript slide show", "pointout the storm"). `BOARDS` in gasgiant/src/brief.ts holds the layout and timing.
- [x] Measurement marks on the stills, without words (Tom: "a lil more pseudo scientific"): crosses, ring lines, grey steps, brightness curve. Dev › Briefing › Marks sets the strength.
- [ ] Tom judges it live.

Tom's story lines, not shown now: "far longer than we can remember, we sought to understand" / "where we came from" / "a beautiful azure world, said to carry answers in its violet underbelly". He also wants a line that says you were bred for the task, locked in the pod and sent to your death.
