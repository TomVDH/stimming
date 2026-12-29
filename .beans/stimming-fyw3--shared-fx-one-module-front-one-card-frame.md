---
# stimming-fyw3
title: 'Shared FX: one module front, one card frame'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-19T11:44:05Z
updated_at: 2026-12-29T06:04:10Z
parent: stimming-vmj5
---


Tom, 2026-12-19: "I am noticing divergence and not quite clean modularization and set up of our shared fx cards".

Plan approved by Tom, 2026-12-19: docs/plans/fx-front.md. Steps 1 to 3 (beans and docs, card frame and guard test, Film end to end) run here. Steps 4 to 8 get their own beans.

- [x] 1 Beans and docs
- [x] 2 Card frame, families, Compare pickers, Toys tab data
- [x] 2 tests/fx-standard.test.mjs with a shrinking exceptions list
- [x] 2 fxHash the same on every still card
- [x] Tom looks at the frame ("Start the Film card", 2026-12-19)
- [x] 3 Film: one front, one card, stocks, weave, flicker, sensors, Bulb, Expose in the module
- [ ] 3 Pilots: Star Chart, Planetarium, Deep Field, Flare stack
- [ ] Tom looks at Film

Found, not fixed: `tests/devwires.test.mjs` fails on `main` too. `glow.neon` fixes `falloff`, which has no Dev row. Step 4 (stimming-ntro) gives Glow's front a `falloff` row.

Sonder, 2026-12-19: its picture chain (stimming-um9j) builds on `film-tsl.ts` and `bokeh-tsl.ts`. Step 3 edits `film-tsl.ts`: additions only, off by default, the present calls unchanged. Waiting for Tom, not started there: `wetglass-tsl.ts` and a `backend` hook in `wetglass-sim.ts`.

## Lab check, 2026-12-19

Old lab (204d14379) against the new frame, 1280 x 800, in the Browser pane:
- 22 still cards give the same fxHash. Three post, Camera, Film WebGL and Ocean match with a fixed seed. Screen GI, Screen reflections and Fire match by eye: their hash changes on each load in the old lab too.
- Split, reset, the Toys tab, the picker, Play, Step, Gust, the opal drag, All together and All checks work. No console error.
- 375 x 812 and 812 x 375: no overflow.

Faults that were on main before, fixed here:
- Jet exhaust did not load since 2026-12-14: the craft became a model file. The bench now loads it, and one three.js version serves it.
- Flash guard showed no difference. Direct3D folds 0 / 0 to 1, and an odd canvas height blurs past the middle row. The card now opens on its broken test card.

For step 5: Fog volume at Density 1 is nearly the same as at 0 on the night sea scene.

## Film, 2026-12-19

- FILM_FX (shared/film.ts) holds all 17 keys. Both backends take them. Stock 0 is the default and adds nothing.
- Old film code against new, 640 x 400, four looks: film-gl.ts gives the same pixels. film-tsl.ts differs by 1 in 255 at most, on under 0.001 % of values.
- A toy's film code grows by 2.7 to 2.9 KB gzipped. The plan said about 1 KB.
- One Film card replaces Camera, Film WebGL and Film finish. It films the dockyard on either backend; Split puts the two side by side.
- Left out of the card, as no toy can use them: focal length, 3:2 pulldown, three.js object blur and TRAA, the car and the pillars.
- Night starts its halation at a lower light level than the other stocks, so its rims show as they did in the lab.
- Found: a TSL pass() node draws once per screen refresh. A bench that draws several frames at once must render to its own target.
- Star Chart's WebGL2 film is wired by hand: its new Dev rows do nothing until the pilot.

## Where it stands, 2026-12-20

Steps 1 to 3, the Grade card (stimming-rh6k), the Clouds and Operator camera cards (stimming-tjsk, stimming-njfm) and the Albedo quay view (stimming-hpb8) are merged into main (Tom: 'comit puish and merge all -- even if WIP'). No PR and no `/code-review`: the plan asked for both.

- [x] Run `/code-review` over the merged range
- [ ] Pilots: Star Chart first. Its WebGL2 film is wired by hand, its `devFilm` stub has no `setMedium` or `setLens`, and `render.ts` has a gate weave of its own. Deep Field keeps its own grain off while filming
- [ ] Steps 4 to 8: stimming-ntro, stimming-iqo7, stimming-hhw0, stimming-62n2, stimming-odns
- [ ] Waiting for Tom: stimming-a5o3 (Reset in toys), stimming-w6ks (Film `was` option), stimming-skru (AgX turns greys blue), the WebGPU blur cap (stimming-8iij)

## Code review fixes, 2026-12-28

The review of 2026-12-20 covers 204d14379 to 189b9ce47. Its fixes are carried over to main at a4039aaaf, and the lab part to shaderbench/.

- AgX: some White point and Contrast settings gave a white picture.
- Operator camera: the pan ran away at the shortest lag.
- Film on WebGPU, finish in the toy's frame: a medium with halation and no body now draws the halation once.
- fxrows.ts: a Dev value stored under a key's old module moves to the new one, so Reset and Copy FX see it.
- Shader bench: a card that failed loads again on the next visit; closed benches drop their listeners; Compare and Parts keep the focus; `?m=filmgl` and `?m=finish` open Film; a drag on Operator camera no longer turns one half of Compare.
- Credits: ARRI's false colour layout.

Left out, as main has its own version: a single light's flare (`filmRig`), `&gl` and `&gpu` in the address, the `surfaces.ts` row, the drag rule of Clouds.

Checked: 119 type projects pass. Three tests fail, and the same three fail on clean main: query-flags, benchdocs, the bench tile list. Film, Fog on WebGL2, Operator camera and Grade seen in the pane.

- [ ] Planetarium on a probe camera loses its grain and halation when a medium is set. Toy side: for the Planetarium pilot.
