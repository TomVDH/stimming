---
# stimming-fs0e
title: 'Toy: Broodsnijmachine (bread slicer) MVP in the Lab'
status: in-progress
type: feature
priority: normal
created_at: 2026-11-30T03:52:00Z
updated_at: 2026-12-06T21:57:01Z
---

Belgium series. The bread slicer on a bakery counter: lay a loaf in the cradle, pull the lever, the blades shake through it, slices fan on the chute, a tap bags them, then the next loaf. Id `broodsnijder`, three.js 0.170, no sound, wordless. Tom picked it on 2026-11-29.

## Checklist

- [x] Scaffold: page, main.js, docs/toys/broodsnijder.md, toys.json Lab entry
- [x] Scene and machine: enamel body, cradle, blade bank, lever, chute, bag
- [x] Loaf: slice meshes, crust and crumb textures
- [x] Drag the loaf into the cradle
- [x] Lever drives the cut; blade shake; crumbs fall
- [x] Slices slide out and fan on the chute
- [x] Tap to bag; clip closes; fresh loaf
- [x] Keys, reset, reduced motion, idle stop
- [x] QA in the in-app pane
- [x] Commit and push

## Notes

- `tools/new-toy.mjs` does not exist (`stimming-wrxq` is todo); the scaffold is by hand.
- Reduced motion is not checked live; the pane cannot emulate it.

## Open, for Tom

- [ ] Tom judges the MVP
- [x] Lab tile in the menu `index.html` (Tom: yes; `stimming-l6lp`)
- [ ] Favicon `shared/favicons/broodsnijder.png` (the tool needs Playwright)

## After the MVP (Tom, 2026-11-29)

Tom: "we will significantly model out this machine nad have insanely cinemattic cuts dramatic af -- for the bread". Cuts are camera cuts. The machine model comes first.

- [x] The machine modelled in full (`machine.js`)
- [ ] Tom judges the machine model
- [x] Camera cuts for the slicing: six shots, hard cuts, film bars
- [ ] Tom judges the camera cuts

- [x] The bag creased (`bag.js`); Tom: "let's crease the bag"
- [ ] Tom judges the bag
- [x] The bread model tuned (`loaf.js` rebuilt)
- [ ] Tom judges the bread
- [x] Long, dramatic bread cuts, anime inspired: the slash finish
- [ ] Tom judges the slash finish
- [ ] More bread types, each with its own cut (Tom, 2026-11-29: "depending on the type of bread -- the cut changes"); Tom picks the breads

- [x] Stone rye, the second bread: three pulls, sparks, the slab finish (Tom: "You pick one")
- [ ] Tom judges the rye

- [x] Baguette, the third bread: tapered round loaf, scores, the katana finish (Tom: "Baguette")
- [ ] Tom judges the baguette

- [x] Lava loaf, the fourth bread: glow maps, embers, hot blades, the eruption finish (Tom: "Yes, a dangerous one")
- [ ] Tom judges the lava loaf

- [x] The quiet loaf, the fifth bread: it squirms, opens from the middle, two eyes stare and follow the pointer (Tom: "Yes, a strange one")
- [ ] Tom judges the quiet loaf

- [x] The party loaf, the sixth bread: icing, sprinkles, rainbow crumb, confetti, the wave and the pop (Tom: "Another bread")
- [ ] Tom judges the party loaf

## The cuts get real work (Tom, 2026-11-29)

Tom: "frame blended, motion blur -- 24 fps and ACES etc when they play -- we want a distinct cut per bread -- and all of them may be referential to the type of bread ... not all cuts are simple the loaf going through the breadutter ... ultra fish eye things ... the anime loaf must fly in into its spot -- with the classic coloured bg with lines flying everywhere ... and then a couple of insane YAKUZA inspired takes".

- [x] Film finish for cut shots: 24 fps, frame blend, motion blur, ACES output (`film.js`)
- [ ] Tom judges the film finish
- [x] Tin loaf: fly-in over a coloured ground with speed lines (three takes, then the slam)
- [ ] Tom judges the fly-in
- [x] Tin loaf: yakuza-style takes: freeze-frame cards in Japanese (パン設置, パン切断), a stare-down. Tom: "Words are fine"; "japanese on there that says BREAD PLACED -- BREAD SLICED"
- [ ] Tom judges the takes
- [x] An ultra fisheye lens (film output), with the trailing shot before the drop (Tom: "a fish eye trailing shot of the bread (the mm lowers as the shot nears its conclusion)")
- [ ] A referential cut per bread, one at a time

- [x] Frame blending taken off (Tom: "take off the frame blending -- it's looking kind of weird"); Star Chart grain in (Tom: "same as in star chart grain")

- [x] Bread control in the bar picks any loaf and its cut (Tom: "allow me a control to select between all the cuts we have")
- [x] Tin loaf shots: restless, continuous camera (Tom: "more latent and continuous dramatic movement in the camera for the anime cut")

- [x] Fly-in reworked to Tom's sequence: loaf along the lines, spin, launch to the sky, twinkle, blades wake, second twinkle, fly into place

- [x] The crumb tray opens: a bed of mixed crumbs in the Chladni sand look, a spill onto the counter (Tom: "allow us to open the bread machine tray")
- [x] Fly-in comes from behind the machine (Tom)
- [x] Bread control names each cut (Tom)

- [x] The anime cut is a special: one loaf in five by chance, a secret knock on the lever knob, a Settings row (Sometimes, Always, Never); the tin loaf's own cut is the plain one (Tom: "a special cut that triggers randomly or with a particular sequence")
- [ ] A selection of on-the-nose cuts per bread (each has one now)
- [x] A second special: orbit (stars, flyby, docking, card, zero-gravity drift finish). Tom: "A second special"
- [ ] Tom judges the orbit special

- [x] Orbit card: its own mission-readout style, no Japanese (Tom: "the docking situation has japanese writing -- let's do the specials with full honours always")
- [ ] Ten specials in all (Tom); two built; eight proposed in the toy doc, for Tom to strike or swap

- [x] Special 3, western: standoff, tumbleweed, button eyes, knob twitch, the draw, wanted poster, sepia, slice-by-slice fall (Tom: "Yes, Western")

- [x] Special 4, saucer: tractor beam delivery, comic burst card, abduct finish
- [x] The list of ten revised toward zany, diverse specials (Tom: "they're all filmic -- we can have zany and very thematically diverse ones"); the Heist is dropped
- [x] Special 5 built, 8-bit: fat pixels, a stair of blocks, coins, the slices pop like coins, a score card (Tom: "8-bit platformer")
- [x] Special 6 built, claw: an arcade claw brings the loaf, slips, drops it; a prize ticket; it comes back for a slice and loses it (Tom: "Claw machine")
- [x] Special 7 built, risen: a moonlit grave, the loaf rises and glides home, the slices stand up one by one; no card (Tom: "Risen from grave")
- [x] Cards removed from orbit, saucer and claw (Tom: "the generic text displays dont need to be repeated ALWAYS")
- [x] Special 8 built, magic: hat, wand, puff, the loaf appears; sawn in fifteen, restored, a flourish of cards (Tom: "Magic trick")
- [x] Special 9 built, ring: spotlights, pyro, the climb, the dive, a count of three (Tom: "Ring entrance")
- [x] Bread and animation are separate picks: an Animation row gives any loaf any cut or special (Tom: "all breads can take all anims")
- [x] Special 10 built, pigeons: a flock hauls the loaf in on strings and drops it; it comes back to peck the crumbs (Tom: "All fine, pigeons")
- [x] The bag cuts: slide, inside the bag, the wrap, the clip (Tom: "Bag cuts first")
- [x] Thirty loaf arrivals (`arrivals.js`), random after each bag and on a Bread pick, with a Settings row (Tom: "Loaf arrivals")

- [x] Development plan with the full list and a recipe per kind of change: `docs/plans/broodsnijder.md` (Tom: "establish the list and create a plan ... that even sonnet could do it")
- [ ] Plan WP0 to WP5 open; WP6 blocked on Tom's three answers

- [x] Plan WP1: the bag follows the loaf going in (`bag.js` `shape(k, lead, len)`, `S.lead`); Tom judges it

- [x] Bag paper at three times the mesh detail, smooth, ridged-noise crumple and a crease normal map (Tom: "up res of crinkles and mask out polygons")

- [x] Plan WP2: five to-bag shots and four in-bag shots, drawn at random per loaf (Tom: "a variety of to bag cuts and in bag cuts"); Tom judges it

- [x] Bag cuts tuned: `slideMouth` and `slideRail` no longer hide the loaf behind the bag; framed on the tin loaf and the baguette (Tom: "Tune the cuts")

- [x] Pigeon model refined: teardrop body, eyes, barred wings, folded wings and legs for the row (Tom: "Refine pigeons")

- [x] Plan WP4 started: a bread can hold several cuts and each loaf draws one; first new cut `toast` for the tin loaf (Tom: "More cuts per bread"). Eleven remain, one per commit.

- [x] WP4: second new cut `stack` for the tin loaf (Tom: "Next cut"). Ten remain.

- [x] The machine stands on a wooden board: a butcher block with colour, roughness and normal maps drawn in code (`board.js`) (Tom: "a PBR wooden slate the machine sits on")
- [ ] Plan WP7 open: swirl in the crumb tray, a power switch, functions for the two buttons, more PBR on the machine

- [x] WP7: a drag through the open crumb tray stirs the grains and throws some out (Tom: "swirl through the crumb tray and make a mess")

- [x] Motion blur in the cut shots: sub-frames while the shutter is open, a Settings row (Tom: "lets have motion blur in the cuts as well")
- [x] The list of all cuts, in the toy doc (Tom: "establish list of all cuts we have")

- [x] WP7: a power switch on the lever side (the machine starts off), green = auto-cut, red = emergency stop (Tom: "Yes, as proposed")

- [x] WP8 started: bread 7, the Ice loaf, with its own cut `crack` (Tom: "a total of 15", "You pick one"). Eight breads are proposed.

- [x] WP8: bread 8, the Jelly loaf, with its own cut `wobble` (Tom: "Yes, Jelly loaf"). Seven breads are proposed.

- [x] WP8: bread 9, the Balloon loaf, with its own cut `pop` (Tom: "Yes, Balloon loaf"). Six breads are proposed.

- [x] WP8: bread 10, the Ghost loaf, with its own cut `haunt` (Tom: "Yes, Ghost loaf"). Five breads are proposed.

- [x] WP8: bread 11, the Gold bar loaf, with its own cut `mint` (Tom: "Yes, Gold bar"). Four breads are proposed.

- [x] WP8: bread 12, the Clockwork loaf, with its own cut `unwind` (Tom: "Yes, Clockwork"). Three breads are proposed.

- [x] WP8: bread 13, the Moss loaf, with its own cut `sprout` (Tom: "Yes, Moss loaf"). Two breads are proposed: sponge and magnet.

- [x] WP8: bread 14, the Sponge loaf, with its own cut `wring` (Tom: "Sponge first"). One bread is proposed: magnet.

- [x] WP8 done: bread 15, the Magnet loaf, with its own cut `snap` (Tom: "Yes, Magnet loaf"). All fifteen breads are built; Tom judges each.

- [x] Plan WP0 step 1: the finishes are in `finishes.js`; `main.js` went from 3298 to 2623 lines; no change on screen; all 27 cuts and specials ran clean (Tom: "Yes, split it")

- [x] The toy's name: Bread Machine in English, Broodmachien in Dutch (Tom, 2026-11-30); the id stays `broodsnijder`
- [x] Dynamic font sizing: Tom's picture showed the annex title; done in the shared annex under bean stimming-n4qf

- [x] Dev mode for cuts: six Dev rows, one per stage (spawn, put on, cutting, after cut, before bag, in bag), and a Play button (Tom: "can we get dev mode here to test all cuts")

- [x] Baeksulgi as a bread look, plain cut (Tom: "wanna add baeksulgi as bread type too")
- [x] Dev reel: every cut of one type in turn, with a label of the cut on stage (Tom: "ensure us being able to play all cuts per cut type")
- Direction (Tom, 2026-11-30): cuts are not tied to breads for now; flesh out the cuts.

- [ ] Plan WP9: 15 cuts per type, 35 new cuts planned in docs/plans/broodsnijder.md; Tom picks before any is built (Tom: "lets have 15 min for each", "just plan them out first")

- [x] WP9 cutting cuts: 5 to 15 (Blade line, Grip, Crumb rain, Barcode, Dutch, Crane, Nose ride, Rail, Wire macro, Circle); Auto draws three per loaf (Tom: "Cutting cuts")

- [x] WP9 before bag cuts: 5 to 15 (Bag's eye, Floor skid, Train, Whip pan, High track, Long lens, Roll, Over the bag, Held frame, Vertigo) (Tom: "Yes, before bag")

- [x] WP9 put in bag cuts: 4 to 15 (Last light, Crumbs first, Heel goes, End swell, X-ray, Pull out, Side track, Crease macro, Breath, Backlit, Mouth spin) (Tom: "Yes, put in bag")

- [x] WP9 put on bread cuts: 11 to 15 (Toss, Shove, Hook, Blink); WP9 done, every type with a Dev row has 15 or more (Tom: "Yes, put on bread")

- [ ] Plan WP10 (note for later): each special owns all its stages in one theme, and need not show the board or the machine (Tom, 2026-11-30)

- [ ] WP10: full treatment planned for Anime, Saucer and Orbit (Tom: "saucer, anime and orbit get the full treatment"); Tom picks before any build

- [x] WP10 Anime full treatment: anime scene for the whole loop, Manga panels, Dash, Final blow with a third card, Impact frame (Tom: "Anime")

- [x] WP10 Saucer full treatment: night scene with a field and stars, Scanner, Beam carry, the bag rises into the saucer (Tom: "Saucer")

- [x] WP10 Orbit full treatment: space scene with a rising planet, zero-g crumbs, Bag docking, Seal, clamp and drift away (Tom: "Yes, Orbit"). Anime, Saucer and Orbit are done.

- [x] WP10 8-bit full treatment: brick level under a flat sky, Side scroll, Jump, Item get, Bag get card (Tom: "just do 8 bit for now"). Risen and Magic wait.

- [x] WP11 review drawer (`?review`): every cut in one list, a verdict and a note per cut, a fix list for Claude (Tom: "an elegant way for me to review all the cuts", "Note it, you fix", "Drawer in the toy", "Approve"); build plan in docs/plans/broodsnijder.md
  - [x] Task 1: play engine in main.js
  - [x] Task 2: the drawer, review.js; Full motion button (Tom: "Yes, add it"); stars on special cuts (Tom: "mark special / high fi cuts with a star")
  - [x] Task 3: Tom judges ("Good, commit"); docs; commit and push
- [ ] Tom reviews the cuts in the drawer; Claude fixes each Fix and Drop, one per commit

- [ ] WP12 note for later: after a premium cut (anime, orbit) the world stays in its theme; the table does not come back (Tom: "to be explored after")
