---
# stimming-4e47
title: 'Star Chart: pair 6, XX Tri''s giant spot; the hard limb ring'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T05:54:30Z
updated_at: 2026-12-14T20:08:32Z
parent: stimming-e35i
---


Pair 6 of the two-by-two fix order in stimming-4vft (Tom, 2026-12-06: 'Yes, pair 6').

Fix #9: XX Trianguli's giant spot reads as small scattered spots. Doppler maps show one huge dark region. Make one dominant dark region over about a fifth of the visible disc.
Fix #22: a hard thin ring at the limb reads as a drawn outline, on the giants and also on the Sun and Polaris up close. Soften the rim so the limb frays into the envelope.

- [x] XX Tri: one dominant dark spot region
- [x] Soften the hard limb ring
- [x] Tom judges both live
- [x] Commit through tools/commit.sh

## Summary of Changes

- XX Tri: a new `spotSz` (uniform `uSpotSz`, default 1) scales the big spot; XX Tri takes 1.6, so the spot joins the north cap as one dark region. Przybylski's star keeps 1. Active-region spots go from 1.5 to 0.8.
- Limb: the chromosphere rim drops from 0.8 to 0.3, widens from 2.5 to 4 units, and frays with noise along the limb.
- Tom, 2026-12-06: 'Good, commit pair 6'.
