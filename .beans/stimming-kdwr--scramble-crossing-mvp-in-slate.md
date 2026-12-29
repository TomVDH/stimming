---
# stimming-kdwr
title: 'Scramble crossing: MVP in Slate'
status: in-progress
type: feature
priority: normal
tags:
    - toy:scramble
created_at: 2026-12-06T20:17:43Z
updated_at: 2026-12-14T20:12:06Z
parent: stimming-p0bu
---


An ambient junction seen from above: walk lights go green at once, crowds stream through each other, then cars. Eight real junctions from OpenStreetMap (4 Asian, 4 Belgian). Stack type: Scene (three.js 0.170, TypeScript in scramble/src). Idea 380 in docs/toy-ideas.md. Plan: docs/plans/scramble.md. Slate. Tom judges each step live.

- [x] Tom approves the shape and the plan (2026-12-06)
- [x] 1 Ginza stage: ground, roads, zebras, buildings, sun shadows, top-down view (built; Tom judges)
- [x] 2 Iso view in the bar (built; Tom judges)
- [x] 3 The crowd: wait, cross, form lanes (built; Tom judges)
- [x] 3b Street life: walkers on the pavements all round (Tom, 2026-12-06); built, Tom judges
- [x] 4a Signal cycle: walk and car lights (built; Tom judges)
- [x] 4b Tap a corner for a bigger crowd at the next green (built; Tom judges)
- [x] 5a Hour setting, dusk by default (built; Tom judges)
- [x] 5b Lit windows (built; Tom judges)
- [x] 5c Street lamps (built; Tom judges)
- [x] 6 Cars in the car phase (built; Tom judges)
- [x] Look 1 Ground: asphalt grain, paving, kerbs (built; Tom judges)
- [x] Look 2 Lane markings: centre, lane and stop lines (built; Tom judges)
- [x] Look 3 Wet sheen: puddles, gloss, sky and light streaks (built; Tom judges)
- [x] Look 4a Haze (Tom, 2026-12-06: "Next: Look 4 haze")
- [x] Look 4b Contact shadows (Tom, 2026-12-06: "Next: contact shadows")
- [x] Look 5a Facades (Tom, 2026-12-06: "Next: Look 5 facades")
- [x] Look 5b Roof clutter (Tom, 2026-12-06: "Next: roof clutter")
- [x] 7 The other seven junctions, one at a time (Shibuya, Causeway Bay, Ximending, Keyserlei, Flagey, Zuid and Saint-Lambert, with the Junction setting, arm zebras, right-hand traffic, hand-placed zebras and baked zebra nodes)
- [x] Zebras stop at the kerb; dual roads close their gap; Dev view rows with Copy view JSON (Tom, 2026-12-06)
- [x] Refine: zoom and drag (built; Tom judges)
- [x] Refine: calmer night windows, in runs and lit office floors (built; Tom judges)
- [x] Refine: more real cars; five kinds with glass, wheels, taxi signs (built; Tom judges)
- [x] Refine: signs and neon on the corner buildings, made-up names (Tom, 2026-12-06)
- [x] Refine: bigger blade signs (Tom, 2026-12-06)
- [ ] Refine: crossing textures (Tom, later)
- [x] No idle sleep: the crowd keeps moving (Tom, 2026-12-06: "Yes, keep moving")
- [x] 8 Hardening: reduced motion, phone sizes (checked at 375 x 812; a failed step keeps the loop; under reduced motion a tap stirs the crowd at half pace through the next walk)
- [x] 9 Toy doc complete; Slate tile on its own bean with Tom's yes (stimming-0k9v; the favicon waits on Tom's tools/favicons.mjs run)
