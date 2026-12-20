---
# stimming-8iij
title: 'FX: one Lens card; the Flare module joins it'
status: in-progress
type: task
priority: normal
created_at: 2026-12-19T22:52:53Z
updated_at: 2026-12-20T14:27:01Z
parent: stimming-fyw3
---

Tom, 2026-12-19: "didnt we have a lens flare fx card alr -- do you think it should integrate into film", "wait we have a lens flare module -- is it worhtwhile to integrate that here then????", "Build the Lens card", "no check our blender installation".

One Lens front: lens faults, flare, spikes, diffusion and dirt. Film keeps the medium.
One set of flare controls with two sources: the highlights, or one light the toy names.
The toys that use the old flare keep their picture.

- [x] Lens has its own front; Film keeps the medium; saved values still load
- [x] The flare reads the highlights or the key light, on both backends
- [x] The old looks are presets with the old numbers
- [x] Veiling glare
- [x] Lens card; Film card without lens sections; the Flare card goes
- [x] Both backends match; toys load with no error
- [x] Tests, docs
- [x] Technical names only: Anamorphic, Moiré; Tom: "also did you call it "buoy business settings"?? wtf"
- [x] The Moiré sheet's flare is a flare type
- [x] The chart's lights flare, switch and drag; Tom: "give me the ability to activate the lights as lens flare lights -- and drag them around too pls"
- [x] Bugs from Astra's adversarial review (below)
- [x] Smooth, realistic spikes and streak; the weave's own size, dispersion and twist; Tom: "NEED TO BE IMPROVEd -- nicely and realistically blended"
- [x] Each chart light its own flare; Tom: "allow me to invidiualy set the lens flares on the test card"
- [x] One Lens flare group with every amount in view; Tom: "Why have those changes gotten burried?", "the menus dont make sense"
- [x] The flare diagram names its parts and leads to their controls; Tom: "made a little more intuitive PLEASE"
- [x] No pass and no redraw without a reason
- [x] The pattern written down for the other cards; Tom: "the absolute pattern going forward"
- [ ] Tom looks at Lens

## Notes


- [x] Bug, Tom: "5-point diffraction is glitched when a lens with 5 spikes by defaukt is picked". Not reproduced yet. No lens in shared/lens.ts has 5 blades (Biotar 10, Petzval 14, Triplet 6, Planar 6, Anamorphic 8, Fisheye 6). Biotar draws 5 lines, 10 spikes: check it first. The spikes come from lensSpikes() and lensLines() in shared/lens.ts.

Fixed: the spike passes took steps too wide for their taps, so a spike broke into beads. Each pass now steps no further than the pass before reaches.

Design:
- shared/lens-fx.ts holds LENS_FX and the lens knobs now in film.ts. split and dirt move there; values saved under film still load.
- source: Highlights or Key light. model: Traced, Spherical (flFlare) or Anamorphic (flBuoy). The model shows with Key light only.
- WebGL2 pastes FLARE and FLARE_LENS from flare.js. WebGPU uses flare-tsl.ts, which needs a twin of flLens().
- Traced with Key light masks the ghosts, the streak and the spikes round the light's place.
- New knobs: veiling glare, spectral ring, flare size, ghost size, spacing, dispersion and rear ghost, streak length, width and tint, temperature. All are off by default.
- Sections: Lens; Lens flare; Ghosts; Diffraction spikes; Diffusion and dirt.
- flare.js and DEV_ROWS.flare stay: 15 toys load flare.js and walker uses its rows.

Tom, 2026-12-19: "We are not copying but we're taking direct engineering from it -- fully", and "for lens lfares have we compeltely lost our BB style lens flares and what not that we had already? I can't quite see the control for selecting the lens flare etc anymore". So the Lens flare group opens with one Flare type choice, and Buoy Business is named in it.

## Checked 2026-12-19

- Spherical against `flFlare()` and Buoy Business against `flBuoy()`, at the values of Railgun, Ascent, Ship launch and Beer pour: largest difference 2.4e-7, on WebGL2 in float.
- WebGPU beside WebGL2: the four flare types, the four light sources, coating, dirt and spikes meet at the seam.
- Whiteout, Planetarium, Star Chart, Rain on glass, Railgun and Ship launch open with `?dev` and no console error. None loads the lens stage.
- Key light is its own source for the streak and the spikes, so a lit window behind it adds nothing.
- `FLARE_PSEUDO` is gone from `flare.js`: no toy called it, and Highlights does its job.

## Astra's review, 2026-12-19

GPT-6.3-Astra through the Codex CLI, read only. Verdict: do not roll the pattern out yet.

- [x] Compare: Play lost after a backend switch; one clock and one camera for both sides
- [x] `lensPlace()` fails to converge under strong distortion: up to 429 px off with Fisheye (reproduced)
- [x] Streak length jumps in brightness where a pass is added: 2.984 to 4.597 (reproduced)
- [x] Dragging ignores distortion and camera moves
- [x] A toy's preset and Compare resolve values in two ways; Reset Lens flare leaves Ghosting on
- [x] The two backends read the highlights at different mip levels
- [x] A document listener outlives a discarded bench
- [x] Neutral TSL shutter costs a full pass and 14 taps

## Finished 2026-12-20

Tom: "Finish the Lens card".

- Spikes are the simulated diffraction pattern of the aperture (`shared/starburst.ts`, method of Hullin 2011). Each of the six sources draws its own.
- Each part has one amount in every flare type; at 0 it is off. An amount of 1 looks as strong in each type.
- An anamorphic lens widens the spikes and ghosts by its squeeze.
- A chart light keeps a flare of its own; Follow All gives it back.
- WebGL2 beside WebGPU: no seam with Key light, Anamorphic and Moiré on three lights at once. Spherical and Highlights match side by side.
- An idle shutter costs one copy on WebGPU.

- [ ] WebGPU motion blur has no quarter-frame cap, as WebGL2 has. It changes fast turns in toys on `makeFilm`, so it needs Tom's yes.

## Open, 2026-12-20

Merged into main before Tom's sign-off (Tom: 'comit puish and merge all -- even if WIP').

- [ ] The Highlights flare type still draws fitted spikes, not the simulated pattern
- [ ] The anamorphic look: flare and grain stretch sideways. The Kawase 2015 slides are offline, so find another source first
- [ ] Not tried on a real touch screen; Compare with Play not tried
