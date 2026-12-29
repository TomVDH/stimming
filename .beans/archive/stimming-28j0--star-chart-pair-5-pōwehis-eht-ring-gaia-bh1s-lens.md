---
# stimming-28j0
title: 'Star Chart: pair 5, Pōwehi''s EHT ring; Gaia BH1''s lens arcs'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T05:40:21Z
updated_at: 2026-12-14T20:07:01Z
parent: stimming-e35i
---


Pair 5 of the two-by-two fix order in stimming-4vft (Tom, 2026-12-06: 'Yes, pair 5').

Fix #8: Pōwehi (M87*) reads as a wide cloud tunnel, not the EHT ring. The EHT ring is thin, its lower (south) arc brighter; the jet points west (PA about 260 to 290 degrees), not straight up.
Fix #15: Gaia BH1's lens rings read as a bright bullseye. Make the arcs thinner and fainter; keep the shadow small.

- [x] Pōwehi: thin bright ring, brighter lower arc, jet to the west
- [x] Gaia BH1: thinner, fainter lens arcs
- [x] Tom judges both live
- [x] Commit through tools/commit.sh

## Summary of Changes

- Pōwehi: the hot thin flow (`riaf`) at half reach (`vol.reach` 9) gives a thin ring, brightest to the south; `hot: 0` keeps Sagittarius A*'s hot-spot flares off.
- Hole frames take a roll round the line of sight (`uHole.x` = 1 + roll); Pōwehi's roll 5.03 turns its jet west, PA about 288 degrees. The galaxy's jet axis and the tap-to-drop mapping follow the roll.
- Gaia BH1: the inner ringlet is gone; the Einstein ring is half as wide and fades between its crescents; the photon ring is about half as bright.
- Tom, 2026-12-06: 'Good, commit pair 5'.
