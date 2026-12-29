---
# stimming-ixm3
title: 'Gas giant dive: the Scryer briefing panel and a Dev settings cleanup'
status: in-progress
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-23T01:10:45Z
updated_at: 2026-12-23T08:44:39Z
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

Six full-frame long-lens shots, 43.5 s: a telescope picture of the star with the planet as a dot, two telescope pictures of the planet through the shared Probe camera, the far planet, the sun with the shared Flare, the great storm. Film mode applies to all six. All the marks share one place in the frame. Star Chart's dip to black then brings up the live view. `CUTS` in gasgiant/src/brief.ts holds the framing and timing. The slide show with filters and marks is in f5bc111e0.
- [x] Swap the sun and the storm; add a far shot.
- [x] A couple of telescope pictures of the planet: filtered, a bit vague.
- [x] The sun shot: black space, a thin layered rim, a softer sun and flare.
- [x] The first shot stands under the title, so the live view does not show first.
- [x] Lines shaded into the shots, as flavour; two in the first shot. Tom, 2026-12-23: "you were raised for this" and "directive expend scryers" do not hit; both are rewritten. Text and type: `WORDS` in gasgiant/src/words.ts.
- [x] The telescope pictures move at Film's 30 fps: the camera's own 12 fps held frames.
- [x] The text enters and leaves with a Signal Stim flash, in the shader.
- [x] Hard steps on the flash's way out, no flash light on the picture, a slower storm.
- [x] Ambience for the briefing: the creepy echo alone, five copies in one reverb. Tom turned down the synth line and the tap hums.
- [x] An optional synth on the third cut only (Tom, 2026-12-23): Dev > Briefing > Synth, third cut; 0 is off.
- [x] Soft typing in place of the flash (Tom, 2026-12-23: "we're gonna go for a soft typing effect instead of the flash -- lets try that").
- [x] Telescope shots first: the star from far off with the planet as a bright dot (Tom, 2026-12-23). A trial shot of the star behind the rings is dropped: "the ring star cut doesnt help".
- [ ] Tom judges it live.

Tom's story lines, the source of the text: "far longer than we can remember, we sought to understand" / "where we came from" / "a beautiful azure world, said to carry answers in its violet underbelly". He also wants a line that says you were bred for the task, locked in the pod and sent to your death.
