---
# stimming-jld0
title: 'Deep Field: plan, then MVP in the Lab'
status: in-progress
type: feature
priority: normal
tags:
    - toy:deepfield
created_at: 2026-12-06T21:53:50Z
updated_at: 2026-12-14T20:10:42Z
parent: stimming-f492
blocked_by:
    - stimming-aenj
---


Galaxies and larger, stranger things (Tom: "massive, strange and supra-galaxy scale items").
Same path as Planetarium: a plan in plan mode, then a Lab MVP on the catalog kit.
The card compares against the Milky Way.
The plan checks overlap with Star Chart's quasar and Sagittarius A*, and with Galaxy's look.

## Plan (plan mode, Tom approves)

- [x] Roster and groups
- [x] What a tap does
- [x] The view and the zoom stops; what turning means at this scale
- [x] Renderer type
- [x] MVP scope
- [x] The card's compare body (the Milky Way), and the needs from the catalog kit
- [x] Overlap: Galaxy, Star Chart (3C 273, Sagittarius A*, the lens scenes), Event horizon
- [x] `docs/plans/deepfield.md` with a status line; Tom approves it (2026-12-06)

## MVP (`docs/plans/deepfield.md`): Milky Way, Sombrero, cosmic web

- [x] 0. Gate: lifted by Tom (2026-12-06, "Get an MVP"); the card, rail and clock still wait for the kit (`stimming-2gks`)
- [ ] 1. Scaffold: page, backend pick, bar, tray, stand-ins, kit card (spiral mark, look-back line)
- [ ] 2. The camera: four stops, glide in, sway, rail, L, drag tilt
- [x] 3. The Milky Way's stars and turn
- [x] 4. The Milky Way's dust and gas (Star Chart's 3C 273 craft in TSL)
- [ ] 5. The Sombrero (guide image: Tom's yes per file)
- [ ] 6. The deep field backdrop at x32
- [x] 7. The cosmic web
- [ ] 8. The taps: supernova and echo, sound ring
- [ ] 9. Finish: clock, articles, Dev rows, frame loop, both backends, phones
- [ ] 10. Toy doc; Lab entry and Edge icon (own bean, Tom's yes)

## Progress (2026-12-06)

- Built: the page, both backends, the bar (Object tray, Turn, Motion), four zoom stops with the glide in, sway, L and drag tilt; the Milky Way and the Sombrero as marched volumes with resolved stars; the cosmic web; the sky.
- Waits: the kit card, rail and clock; the Sombrero guide image (Tom's yes); the deep field lens craft; the taps; Dev rows; phone checks; the Lab entry.
- [ ] Easter egg past the web's x32: an interpretive beyond, then string universes, quantum foam or the multiverse at random (Tom, 2026-12-06)
  - [x] Step 1: the web pulls back to x128; the observable universe shows as a ball (Tom: "Good, commit")
  - [x] Step 2: the interpretive beyond: the hall of mirrors (Tom's pick; "Good, commit" with pair 1)
  - [x] Fix: the web ended in a cube, then went flat; it is now a 3D fly-through out to the edge, with redshift, a band that fades galaxies in and out, a first-light crossing, and the first web's soft light (Tom: "Good, commit")
  - [ ] Fix: from x16 to about x45 the edge ball's face fills the screen as a wall; each visit opens there
  - [ ] Step 3: fifteen thresholds at random, built two at a time (Tom: "All of them -- 2 by 2"); the list is in the plan
    - [x] Pair 1: bubble multiverse, render distance (Tom: "Good, commit")
    - [x] Pair 2: quantum foam, hollow universe (Tom: "Good, commit")
    - [x] Pair 3: branes, the firmament (the zoom flies in through the hatch; Tom: 'Good, commit')
    - [x] Pair 4: inside a black hole (Star Chart's Gargantua, ported), snow globe (no hand: Tom); with Star Chart's space rumble (Tom: 'Good, commit')
    - [x] Pair 5: cycles of aeons (Penrose), the zoo (a jar on a lab shelf, an eye behind one-way glass) (Tom: 'Good, commit')
    - [x] Pair 6: the studio set (the hall painted on a canvas drop, our ball a prop on a wire), here be dragons (the known world on an old sea chart, serpents in the margin, a lantern over the chart table) (Tom: 'Good, commit')
    - [ ] Pair 7: turtles all the way down, under construction: not built (Tom: "do toy desk -- not turtles")
    - [x] Last: the desk toy (the menu's Signal Dial on a monitor; our ball at six o'clock; a cursor taps it) (Tom: 'Good, commit')

## Later (Tom, 2026-12-06)

- [ ] First Light: the young universe as a dark fog; the first star burns a clear bubble, shafts leak through gaps (Tom: "we want a scene later on like this")

## Galaxies at bake fidelity (Tom: look at Star Chart's 3C 273 for the volumetrics and the bake, 2026-12-06)

- [x] Plan: GPU bake in the flow frame, read back to a 3D texture; R field, G shade to the core, B knots, A depth (Tom: "Yes, build step 1")
- [x] 1. The Milky Way's dust on the bake and the new march (Tom: "Good, commit")
- [x] 2. Lane shape and spurs in a 2D pattern bake (Tom: "Good, commit")
- [x] 3. Long-lens detail octave (Tom: "Good, commit")
- [x] 3b. Milky Way retune: lit clouds, white and lavender arms, soft billows, from ESO and Hubble pictures (Tom: "Good, commit")
- [x] 3c. Swivel: drag a galaxy to edge-on and round its axis; it stays put; more dust steps on long paths (Tom: "Good, commit")
- [x] 3d. Close-zoom detail: three finer octaves, holes and sharper edges; denser, dimmer dust close in (Tom: "this is looking good for now")
- [x] 3e. Knots as patchy pink nebulae round a white cluster core (Tom: "Good, commit")
- [x] 4. The Sombrero ring on the bake: sharp inner edge, soft outer edge, a faint band each side; its main band closes its billows (Tom: "Good, commit")
- [x] 5. Stars dimmed by the baked lanes: two samples of the galaxy's bake along each sight line (Tom: "Good, commit")

## Cosmic web refactor (Tom: "all of this looks bad", 2026-12-06)

- [x] Plan: a Zel'dovich field, voids culled dark, a few cells of depth (Tom: "Yes, build it")
- [x] 1. Particles: the field baked in a worker, soft splats, sub-boxes (Tom: "better")
- [x] 2. Volumetric threads: a marched volume tried, then dropped; 3 Mpc splats give smoky strands (Tom: "Good, commit")
- [x] 3. Toy doc lines; commit on Tom's yes
- [x] Fix: the brown first-light wash, a flat blotchy brown screen near the edge crossing (Tom: "remember this ugly motherfucker"; edge and sky, its own change)
