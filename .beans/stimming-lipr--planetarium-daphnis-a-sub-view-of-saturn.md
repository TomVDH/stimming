---
# stimming-lipr
title: 'Planetarium: Daphnis, a sub-view of Saturn'
status: todo
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T03:13:48Z
updated_at: 2026-12-14T20:11:22Z
parent: stimming-f492
---


Tom, 2026-12-07: 'Lets do daphnis too -- we already kind of have her'. Answers: a full sub-view of Saturn (Moons tray, card, article, photos); no dot on Saturn's pull-back view.

What exists: `world/daphnis.ts` draws a lumpy 8 km mesh fixed in the Keeler gap at azimuth -60 (`DAPHNIS_AZ`), with a camera cut `daphnis` in Saturn's view (`view/cuts.ts`); `world/rings.ts` draws the gap and its edge waves from one uniform, Daphnis's angle (`saturn.rings.daphnis`), set once. No `WORLDS` or `SATS` row, no map (none exists), no card.

## Design (needs Tom's look before the commit)

- Sub-view body: `WORLDS.daphnis`, parent `saturn`, a lump drawn in code as Phobos is (`world/phobos.ts`), after Wikipedia's infobox: 9.8 x 8.4 x 5.6 km (Thomas 2020; the old mesh has Porco 2007's 8.6 x 8.2 x 6.4), orbit 136,505.5 km, 0.5940798 d (14.26 h), inclination 0.0036 deg, synchronous, albedo 0.91, density 0.276 g/cm3.
- A real orbit needs a `SATS` row (`satOf`), and `SATS` draws the pull-back dots: add a flag so this row draws no dot (Tom: no dot). Moon positions come from `L0` (JPL's elements); if JPL has none for Daphnis, ask Tom before using another source.
- In the sub-view the eye rides the orbit (`rideOrbit`), so Saturn's rings pass behind. The ring's edge waves follow the moon: set `saturn.rings.daphnis` from the moon's angle in the ring's plane each frame.
- Saturn's own view keeps the fixed stand-in mesh and its cut. Hide the stand-in while the sub-view is shown, so there is one Daphnis.
- Photos: PIA21056 (Cassini, 16 Jan 2017, Daphnis in the Keeler gap) and one more (check PIA numbers on images.nasa.gov).

## Checklist

- [ ] Tom's yes on the design above (stand-in hidden in the sub-view, waves follow the orbit)
- [ ] `L0` and the orbit row (no dot)
- [ ] WORLDS, MOONS.saturn, FACTS (infobox only), glyph, FRAME, OPEN_LIT, cuts
- [ ] The lump in code (`world/daphnis-body.ts` or inside `daphnis.ts`), after Cassini's images (equatorial ridge, grooves)
- [ ] Ring waves follow the moon in the sub-view; the stand-in hides
- [ ] Article (Wikipedia), two fun facts, names, two photos; CREDITS rows; photo plan; toy doc
- [ ] Tom judges it live; committed and pushed
