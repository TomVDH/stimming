---
# stimming-xh8y
title: 'Toy: Phaeton'
status: completed
type: feature
priority: normal
tags:
    - toy:phaeton
created_at: 2026-11-10T08:52:13Z
updated_at: 2026-12-14T20:07:58Z
---


A new Lab toy at `phaeton/`: a rail gun on a salt flat; the slug goes through a row of mixed targets in bullet time. Tom named it Phaeton (2026-11-10). The Lab toy Railgun (`railgun/`, stimming-f793) is a different toy and stays as it is.

Tier 4, three.js 0.170. Plan: `docs/plans/phaeton.md`.

- [x] Brainstorm the direction with Tom
- [x] Plan in docs/plans/phaeton.md
- [x] Blockout at phaeton/index.html
- [x] toys.json entry and Lab menu entry
- [x] Stills to Tom
- [x] Commit through tools/commit.sh

## Not a duplicate

Reopened 2026-11-10. Tom saw the Railgun clash and named this toy Phaeton: a separate Lab toy, own folder.

## Diorama pass (Tom, 2026-11-10)

Tom moved the toy to a side diorama with hands-on diegetic loading (rack, crane, lever, capacitors, lamps), firing sideways. Stage on a plinth. Other modes later.

- [x] Diorama blockout: slab, gun machines, load, lock, charge, fire, vent, track camera
- [x] Task 2: a hit per material
- [x] Task 3: modes: Range, Corridor, Aquarium, Depth
- [ ] Graphics pass: from blockout to finished look
  - [x] Atomic-age restyle of the machines; bloom, tilt-shift, grade
  - [x] Light: contact shadows, rim light, a low sun, a cloud sea under the diorama
  - [x] Materials: edge wear, patina, salt glitter
  - [x] Effects: muzzle plasma, dust ring, heat shimmer, sparks, clear ice
- [x] Sound: machines, charge, fire, hits, snap; muted by default (2026-11-10, not yet heard by Tom)
- [x] Phone: portrait looks down the lane at three-quarters; landscape keeps the side view; bar fits at 375 x 812 and 812 x 375
- [x] Slow-frame ladder: lower pixel ratio, then no tilt blur and 1024 shadows; throttled frames do not count
- [ ] Real fps: the hidden browser pane throttles the GPU, so its numbers are not valid; measure with the pane visible or on a device

## Rework: Strobe studio (Tom, 2026-11-15)

Tom: the idea stays; the hit is weak and the look is wrong. New build from zero. Plan: `docs/plans/phaeton.md`.
Look: a black strobe studio. Hit: a photo per target. Time scrub: a second step.

- [x] Plan approved by Tom
- [x] Kit: `shot.js`, `debris.js`, `fracture.js`, with `tests/phaeton-core.test.mjs`
- [x] Look spike `phaeton/looks.html`: studio, bench, first-pass gun, six light bulbs, the photo sequence
- [x] Tom's verdict on the first spike (2026-11-15): he likes the atompunk style and the loading; he saw no strobe lab. Picks: dark lab with the atompunk gear; the photo as an object
- [x] Atompunk machines in the dark lab (`phaeton/machines.js`), with load, lock, charge, fire
- [x] Plate rack: each flash leaves a print on a plate above its target
- [ ] Tom's verdict on the second spike
- [ ] Later round (Tom): "the toy isn't intuitive"
- [ ] The other five kinds: apple, water balloon, card, gel block, steel plate
- [ ] The page: gun and loading in the new look, bar, sound, Flash setting, phones; today's page to `legacy.html`
- [ ] Time scrub
- [ ] Fracture at load takes about 0.5 s for six bulbs: move it to idle time
