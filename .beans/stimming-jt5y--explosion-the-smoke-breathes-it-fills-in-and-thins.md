---
# stimming-jt5y
title: 'Explosion: the smoke breathes, it fills in and thins out again'
status: completed
type: bug
priority: normal
tags:
    - toy:cloudbottle
created_at: 2026-12-25T00:37:31Z
updated_at: 2026-12-25T00:41:00Z
---

Tom, 2026-12-24: 'the marches for all smoke effects tend to have a periodical jitter going to it -- like they fill in and then out again'.

- [x] Measure the pulse against the noise's turn
- [x] Fix it in shared/explosion.ts, so Volcano gets it too
- [x] Look for the same fault in the other smoke modules

## Summary of Changes
Cause: the billows take two noise sets in turn. `max()` joined them, so the smoke got fuller while both were on, and the fine detail jumped from one set to the other. That came twice in each turn.
Fix in `shared/explosion.ts`: the sets add round their mean with weights whose squares sum to 1, so the spread stays the same. The march also lands on its own steps again after an empty block, and looks back over the whole last step for the surface.
Measured on moving gas, 330 steps, swing round a running mean: desert cover 3.59 to 0.22 %, light 3.66 to 0.53 %; oil cover 3.68 to 0.62 %, light 8.2 to 1.87 %. Desert draws in about 11 ms, from 7 to 10.
Same fault: `fxlab/nukes/cloud.js` (told that session). `cloudbottle/fluid.js` also turns two sets by a plain cross-fade; not measured. The gas still steps 30 times a second.
