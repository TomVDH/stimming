---
# stimming-amd4
title: 'Fireworks: first-wave review pass'
status: in-progress
type: feature
priority: normal
tags:
    - toy:fireworks
created_at: 2026-12-13T12:27:39Z
updated_at: 2026-12-14T20:08:40Z
parent: stimming-e74b
---


Fireworks share of the first-wave review (parent stimming-e74b). Tom's asks and answers live in the parent.

Exists today (checked 2026-12-13): click or hold the sky to launch (hold to 2x calibre); Showtime, a one-minute five-act show; static shell icons in the tray; silent heat lightning under thick cloud; lens flare (makeFlares); scenes bay (ships), island and a Vancouver-style harbour city behind `?scene=` (not shipped, no city firework); the sky tear with an eye after a 6 s hold.

## Fixes
- [x] Remove the sky monster (Tom, 2026-12-13: 'no sky tear'): tear, red void and eye gone; the 6 s hold keeps its big burst and orange meteor shower
- [x] Shape fireworks rare in the full show: the zany act is now a colour act of classics; one show in three gets one shape shell

- [x] GPU safety (Tom, 2026-12-13): start at 0.45 MP, grow after clean frames up to 1.6 MP, a lost context stops the toy with a note and never retries (checked in headless Edge)

## Fidelity
- [x] Gentle pass on barges and water: raked hulls, bulwarks, mortar tube racks, a shed with a mast; steel specular, rust low, a wet waterline; a gentle bob (still in reduced motion); a faint wide sheen under bursts on the water (checked in headless Edge). Moving the water to a shared module stays open.
- [x] Lens flare on shared/flare.js: the pass imports FLARE and uses flLine, flGhosts and flWarm; the same maths, so the look is unchanged; no shared edit

## New content
- [x] Slow TV: after the first input, a calm sparse show starts 20 s after the last input and stops 10 min after it; no strobes or salutes; off in reduced motion and during Showtime (checked in headless Edge: a burst fires unasked 22 s after the last tap)
- [ ] Distant water and thunder ambience (sound epic, Tom delivers cuts)
- [x] Vantage points: a View setting (Across the bay, On the water, Up high), V cycles, a 1.2 s ease, a cut in reduced motion (checked in headless Edge)
- [x] Finale dial: hold Finale or F; the barges build from a trickle to about 12 shells a second over 6 s; release fires a gold crown sized by the build, a supernova after a full build (checked in headless Edge)
- [x] Your show (Tom, 2026-12-13): shift-click or long-press a tray shell to add it to a running order of up to 12; a strip above the bar shows it (click a shell to remove, × clears; saved); Showtime plays the order 1.2 s apart, then the gold crown; the strip hides during a show (checked in headless Edge)
- [x] City firework: tower glass mirrors each burst as a soft coloured smear; offices go dark floor by floor and homes window by window as the show grows, and relight over about 10 s (checked in headless Edge). Shipped (Tom, 2026-12-13): a Place setting (The bay, The city), saved; a switch is live in the page: a 450 ms dip to black, the other place builds on its first visit and is kept, no reload (Tom: no page reload). The island stays behind ?scene=island.
- [ ] Five environments: waterside city, mountain village, rolling hills, frozen lake at New Year, bay (spec first, own session)
- [ ] Animated tray previews for all shells: moved to stimming-dvoy (later, Tom 2026-12-14)

## Edu and easter eggs
- [ ] Easter eggs (spec first)

## Debt under the shared-effects rule (2026-12-13)
- Water sheen under bursts lives in the toy's own water copy; it moves with the water to the shared module.
- City tower glass mirror and the dimming windows live in the toy's tower shader; propose them as shared effects if a second toy wants them.

## City polish (Tom, 2026-12-13)
- [x] Mountains: soft ridges, fewer fine crags
- [x] Mountains after the North Shore, from a reference photo (Queen Elizabeth Park view): three ridge rows with sharp crests and straight flanks, a jagged snowy back row with the Lions, valleys at Capilano, Lynn and Seymour (the dome try read comical: Tom)
- [x] Building placement: more variety: uneven blocks, open squares, podiums, setbacks, slabs and point towers; mountains take the bay's ridged shape (Tom: 'take example from first map')
- [x] A second, taller mountain layer far behind the near range (Tom: 'double layers like before with more massive faraway mountains')
- [x] Dev mode in line with the other toys (Tom, 2026-12-13): the old Look panel goes; the shell Dev sheet takes its rows; flare, glow, grade, clouds and sky use shared devrows
- [ ] Missing module roots, each a shared bean if Tom wants them: flare fade times, glow radius and resolution, clouds cover and depth, grade lift, sky ambient
- [ ] Light response: organic and deterministic dimming
- [ ] Quayside water flashes when a lot goes up
- [ ] Cloud blend over the city (cloud work: shared-effects rule applies)

- [ ] Dev sheet: swap the toy's own Copy and Reset rows for the shared Copy JSON control and the per-toy presets table once stimming-dagk lands (Tom, 2026-12-13)

- [x] Freighters shaped as ships: raked bow, hatches, cranes, stepped house, funnel (Tom: 'Shape them as ships'); rebuilt after a handymax bulk carrier photo: tall house aft, bridge wings, lifeboats, funnel, rounded stern (Tom: 'ships look like shit -- esp the rear side')
