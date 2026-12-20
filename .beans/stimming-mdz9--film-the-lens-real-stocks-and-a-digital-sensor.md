---
# stimming-mdz9
title: 'Film: the lens, real stocks and a digital sensor'
status: in-progress
type: task
created_at: 2026-12-19T20:32:23Z
updated_at: 2026-12-19T20:32:23Z
parent: stimming-fyw3
---

Tom, 2026-12-19: "roll off lens dit eertc dont seem to work -- pls organize settings and bring as much in as we can that is informed by blender lens sim etc"
Tom, 2026-12-19: "under stock and sensor etc -- can this be behind a switch between film and digital -- can we group ebtter -- can we have more real film stock values -- some photo -- some motion picture as well that we can emulatet"
Tom, 2026-12-19: "then dor digital we have ISO and noise etc ettc -- let's fucking make this very impressive"
Tom, 2026-12-19: "set caemra speed to lower"
Tom, 2026-12-19: "ALSO THE LABELS IN ALL FX CARD PARTS WILL BE GOOD STANDARd, TECHNICAL AND NOT BE ANYTHING OTHER THAN THAT"
Tom, 2026-12-19: "are the dirffaction spikes not lens flare??", "can we get a colour swatch for the grid based preview scenes"
Tom, 2026-12-19: "Can we get small glyphs or graphs or diagrams for all controls here that need it", "can we stack the charts", "and ahnve them go full width"
Tom, 2026-12-19: "can the lesn diret texture be a bit mroe subtle -- ahve more softly feathred random shape blobs and specks"
Tom, 2026-12-19: "when selecting modes and subcontrosl become available just for that mode -- highlight those controsl"
Tom, 2026-12-19: "the diffusion are swqures noiw too"
Tom, 2026-12-19: "can diffraction spikes get a spike or style control too"
Tom, 2026-12-19: "there;s a lens flare in the moire sheet toy as well -- a special one -- bring that one in as a preset as we ll"
Tom, 2026-12-19: "allow all settings groups to be reset to a neutral default here -- this is a new standard going forward"

## Checklist
- [x] Measure what every Film knob changes: Lens dirt 0 %, Halation 1.2 %, Roll-off 1.7 % of the picture
- [x] Six lenses traced from their patents, drawn on both backends
- [x] A switch: none, film, digital
- [x] Real film stocks from their data sheets, photo and cinema, with gauge, push and print
- [x] Digital: sensors with measured noise, ISO, colour noise, in-camera processing, compression
- [x] Lens dirt, Roll-off and Halation that show; a softer dirt texture
- [x] Settings grouped in the order the light travels, in the Dev sheet's style, with marked mode settings
- [x] Technical labels on every FX card
- [x] Figures for the knobs that need one, stacked, full width
- [x] Test chart with the 24 colour patches
- [x] Round diffusion on both backends
- [x] Spike source, reach, rotation, dispersion; Moire veils' cross as Woven mesh
- [x] A Reset to neutral on every group
- [x] Toys with none of it on load none of it (Whiteout, Planetarium, Star Chart, Rain on glass)
- [x] Tests, docs, credits
- [ ] Tom looks at it

## Notes
- Why the old knobs did nothing: the roll-off ran after the tone curve, the dirt had one toy light to light it, the halation took its threshold after the blur. Their maths stay as they were, so Rain on glass and Whiteout keep their picture. The new knobs stand beside them.
- The diffusion was square because it read box-averaged mips. It is now a pyramid of eight halvings read through a B-spline.
- The WebGL2 pyramid broke on a driver that ignores TEXTURE_BASE_LEVEL. The shader names its level instead.
- A toy that uses Film loads about 4.8 KB more, gzipped, than on main.
- For the Bokeh step, as they need depth: tilt-shift, split diopter, depth-based swirl and cat's eye.
