---
# stimming-d4j8
title: 'Beer pour: full refactor (Snow globe glass, physical pour model)'
status: in-progress
type: task
priority: normal
tags:
    - toy:beer
created_at: 2026-11-29T05:17:01Z
updated_at: 2026-12-14T20:10:50Z
---


Tom, 2026-11-28: "full refactor bro, investigate the physics of beer being poured in a glass, take after snow globe's sphere glass shader". Glass: the whole Snow globe recipe. Scope: rebuild render and pour; keep catalogue, bar, sound, shot. Physics: probe 1 (formula model) and probe 2 (live fluid solver) on the shared, renewed geometry; Tom compares. Real beer names stay. Shared checkout, commits on main (side-session rule).

- [x] 0. Split: shader strings, vessel maths and helpers are modules; dead state removed (pour.gain, bot.mouth, uChill, uMistAge); no look change. The scene and model code leaves index.html in the stage that rewrites it.
- [x] 1. Glass: physical transmission shell, stem and foot, studio env (Tom: "Yes, next stage")
- [x] 2. Rim shell (0.28, power 5); bloom unchanged (Tom: "Yes, next stage"). Tom asks for a before and after sheet per stage: docs/qa/beer/r15 onward.
- [x] 3. Prints and lacing as decals; gold rim band restored, not yet checked on a beer that has one (Tom: "Yes, next stage"); sheet r16
- [x] 4. Wet glass on the new material: normal bend, fog as roughness, drops as thick lenses (Tom: "Yes, start probe 1"); sheet r17; late runs not watched
- [x] 5. Probe 1: formula pour model in beer/model.js (entrainment, CO2 store, bubble cloud, wet head with drainage, glugs); node test beer/model.test.mjs (Tom: "Yes, build probe 2"); sheet r18. Open: the 28 degree tilt cap, for Tom.
- [x] 6. Probe 2: FLIP slice solver (surface line) plus a grid-fluid plume on the GPU after Ink Water (Tom: viscous first; then "take a cue from the ink drops"; then "Yes, make it default"). The flag is gone; sheets r19 to r25.
- [x] 7. Toy doc, plan section, captures
- [ ] Open, for Tom: frame time, reduced motion, 812 x 375, idle sleep, other beers, the gold rim band, late wet-glass runs; the 28 degree tilt cap; delete beer/tracer.html?

- [ ] Later (Tom, 2026-11-29): the actual logos for the beers, on glasses and labels.

- [x] Underwater pour (2026-11-29): tight plume while pouring, lingering golden smoke after. Tom: "Yes, that's it". Sheets r27 to r29.
- [ ] Still open from Tom's scene list: the snack in the background (photo, CC0), scene position, glass and shading polish; further perf steps.

- [x] Glass (2026-11-29): the bowl bends the room (shell thickness 1.5, two sides), rim shell and painted far wall off, lens flare off, light bloom, oval softboxes. Tom: "Yes, commit it". Sheets r34, r35.

- [ ] Glass, more work later (Tom, 2026-11-29: "better but far off"). Now: lens strength 5.5 fading at the outline, rim lip, wall line, clear base, edge strips. Sheets r36 to r39. Next real step: own refraction through both walls.

- [x] Glass on a real studio HDRI (Poly Haven Studio Small 09, CC0), clear bowl and foot; bottle grab reworked (slower, one arc, tips on arrival). Tom: "the glass looks better now". Sheets r40 to r43.
- [ ] Next, one at a time (Tom, 2026-11-29): three-point cozy studio light; depth of field; the glow behind the glass; droplets outside the glass, not lensed by the beer.
- [ ] Settings: Reset leaves Light, Foam time, Cold glass and Fizz; no Dev rows.

- [x] Glass thickness, step 1 (2026-11-29): one closed solid, no slit at the floor, foot closed underneath, a round rim in place of the torus bead. Tom: "glass looks better". Sheet r45.
- [x] Glass thickness, step 2: refraction through both faces of the real wall (traceWall), no colour fringes. Tom: "good". Sheets r46, r47.
- [ ] Glass trace cost: about +6 ms a frame at 2x; cut it (bigger steps, analytic bowl crossing, skip on low quality).
- [x] Glass Dev rows under ?dev (Tom asked, 2026-11-29): ten sliders on the shell and foot materials, Copy puts the values on the clipboard.

- [x] Glass defaults from Tom's Dev tuning (2026-11-29): IOR 2, bowl lens 0.1, foot lens 2, frost 0.055, Fresnel 0.36, reflections 1.15, dispersion 0.8, tint 0.09, studio turn -0.4. The wet wall compiles with See-through at 0.

- [x] Duvel's own wordmark on the glass in lacquered rose gold, 5 cm; motto 'Bier met liefde gebrouwen, drink je met verstand.' (Tom, 2026-11-29). Sheets r48, r49.

- [x] Duvel print as PBR metal (physical material, clear coat, studio map), no white wash, no sliver. Tom: sliver gone. Sheet r50.
- [ ] Next from Tom (2026-11-29), one at a time: logo bump (done, r51); logo dark outer border (done, r52 to r54); Duvel bubble column from the floor centre, side sources only low on the bell (done, r55); bottle and its labels (front label art); first placement; objects feel not set down; glass rim light too strong (local rim, done, r58); AO on the foot (done, r56); table depth of field (sharp at the glass; done, r57); golden smoke drifts right (gas now rises along true up; Tom to judge live); nucleation sites fade out or stop.

- [x] Beer surface: rays leaving through the top use the surface normal; steep ones reflect (the silver underside). Barely visible from the toy's camera. Tom: keep.

- [x] Grey edges gone: the glass reflects only the studio's lights (Dark room 0.6); the beer's sides no longer mirror the room. Foam foot hangs into the beer and thins. Sheets r59, r60.

- [x] Glass reflects a dark bar lit from behind (buildBarEnv), after Tom's two bar photos; outline smoothed. Tom: edges brighter next. Sheets r61, r62.

- [x] Brighter edge lines from two side panels behind; subtle Fresnel fill. Tom: looks nice. Sheet r63. Next: the wall's thickness reads gone; refine the distortion.

- [x] Back to the r62 glass (Tom, 2026-11-29: 'the version right after the two photographic references'): r63's edge panels and fill rolled back; the live scene reflections were tried and dropped (patch kept in the session scratchpad).

- [x] Far lip and far wall drawn again (glassBack on). Tom: looks good, better later. Sheet r64.

- [x] Soft-edged key panel: its streak fades cleanly. Tom: yes. Sheet r65.
- [ ] Next from Tom (2026-11-29): Duvel only in the tray (done); flare, glow and bloom; redo the bottle; redo the pour effect; an info mode like Star Chart, on Duvel's brand, a small beer showcase.

- [x] Duvel's real front and back labels on the bottle (Tom's art). Two-wall bend tried and dropped (glass in a glass). Sheets r66, r67.

- [x] One lamp (LAMP_POS) for room, beer, bottle, table, rim light, reflections and flare line; behind-left, past the bowl's shoulder (backdrop option A). Sheet r68.

- [x] Bloom input capped at 3: glows stay round, no squares. Sheet r69.

- [x] Table: ambient shade only (no cast shadows), darker pool round the glass. Tom: darker pool. Sheets r70 (dropped), r71.

- [x] A subtle warm top light over the bar (addLights). Measured 33 ms idle, 40 ms pouring at 2x (a second test tab was running too); speed pass queued after foam and pour.

- [x] Speed: coarser wall-trace and beer-march steps with more bisection (glass 160 to 80 steps, bowl crossing 80 to 40, beer 64 to 36); look unchanged. Benchmarks unreliable on a loaded Mac (2026-11-29).

- [x] Cap game: bottle and glass swap places, the camera rises, drag up to lever the opener, pop and hiss, cap flies and lands, mist; a beat, swap back, then the pour. Tom: keep. Sheets r72 to r74.
- [x] Duvel's glass 7% shorter (GLASS_SY), 53.5 cl to the rim. Sheet r75.
- [x] Duvel's head fills to the rim (headK 1.7, power 1.9, half 160). Sheet r76.
- [x] Finer head bubbles for Duvel (cell 0.045 cm). Tom: commit.
- [ ] Next: liquid Dev rows; foam and stream rework; more speed cuts.

- [x] Speed A/B (2026-11-29): pixel count dominates; the wall trace costs ~0, the glass ~8 ms. Slow-frame step wired in (High to Standard, Standard to 1). Recorder exposes more parts for tests.

- [x] Liquid Dev rows under ?dev: colour depth, haze, backlight, shimmer, creamy band, side darkening.

- [x] Speed: the room layer draws at a pixel ratio of 1.25 at most (about 39% of its pixels on High); look unchanged.

- [x] Backdrop B: the back bar (shelf glints, cooler far wall, lit bar-top edge); random bokeh out. Sheet r77.

- [x] Stream: a bulge per glug down the jet (stronger in a steep bottle); reflects the dark bar; a touch clearer. Sheet r78.

- [x] Foam: creamy head (pattern contrast scales with bubble size), brighter, more backlit glow. Sheet r79.

- [x] Info mode (I): a Duvel card and article after Star Chart, in Duvel's look; facts checked against EN and NL Wikipedia. Sheet r80.

- [x] Lamp: a frosted globe, a hot core inside the broad glow; only the core blooms. A narrow glow made the beer show a disc (dropped). Sheet r83.

- [x] Westmalle Tripel, second of the five: Tom's gold label on the bottle, the red crest in full colour on the chalice, its card and article (EN and NL Wikipedia). The choice shows the detailed beers. Sheets r81, r82.
- [x] Chimay Blue, third of the five: the blue label unrolled from a CC0 Commons photo, the gold shield on the chalice, its card and article (EN and NL Wikipedia). Sheet r84.
- [x] Pauwel Kwak, fourth of the five: the oval label joined from two Commons photos, the neck label, the real signature on the glass, its card and article. Sheet r85.
- [x] Lindemans Kriek, fifth of the five: its label unrolled from a Commons photo on a red-to-black fade, red neck foil, the white wordmark on the tulip, its card and article. Sheet r86.
- [ ] Next: the tray with flipbook previews for the five. Paused 2026-11-29: Tom rejected the first bake (low-res photo tiles). Uncommitted tray files in the checkout; hand-over note in the side-session notes (beer-tray-handoff.md).

- [ ] WIP committed 2026-11-29 on Tom's yes: the tray and its first bake (look rejected). Rework the previews before calling it done.
