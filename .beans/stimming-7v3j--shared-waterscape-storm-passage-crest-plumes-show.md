---
# stimming-7v3j
title: 'Shared waterscape: Storm Passage crest plumes show on the Ocean card'
status: completed
type: bug
created_at: 2026-12-14T03:03:14Z
updated_at: 2026-12-14T03:03:14Z
---

Tom, 2026-12-14: 'we still dont have the github-provided sprites topping the crests like was on that storm demo'.

## Summary of Changes

Three causes, all fixed in the module:
- The plume test read only the FFT cells. Storm Passage has no rollers; ours do, so roller crests now join the test (seasplash.ts).
- The spray sat at the water's rest point, not where the choppy surface shows it; surfaceAt() finds the shown point (waterscape.ts).
- Storm Passage's plume cover is tuned for a night sea. On a lit sea it was near invisible; the default gain is now 3 (sprayAlpha option).

Checked in the pane at the card's default view: plumes stand on the crest tops.
