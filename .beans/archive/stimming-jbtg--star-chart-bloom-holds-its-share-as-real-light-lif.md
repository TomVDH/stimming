---
# stimming-jbtg
title: 'Star Chart: bloom holds its share as Real light lifts the exposure'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T19:48:57Z
updated_at: 2026-12-14T20:07:35Z
parent: stimming-e35i
---


Item G2 of stimming-sl8z (Tom, 2026-12-06: "the glow is fierce and the bloom etc is a little too unrefined").

The FINAL pass adds the bloom before grade(). grade() multiplies by the Real light lift (up to 4.6 times far out), so the far glow balloons. Fix: divide the bloom weight by the base lift. Close views keep their look. Eggs keep their own lift pulse.

## Checklist

- [x] Claim render.js and main.js lines with the Star Chart chat
- [x] Measure the bloom share on the Sun before: full view, x4, x16
- [x] Make the change; measure after
- [x] Tom judges it live ("Yes, commit G2", relayed by the graphics chat)
- [x] Commit through tools/commit.sh

## Measures (2026-12-06, :8001, pane shown)

The bloom's share is the light the bloom adds, over the frame's light, bloom on against bloom off.

| Zoom z | Lift | Before | After |
|---|---|---|---|
| 1.2 | 1.0 | 0.013 to 0.024 | 0.010 |
| 2 (full star) | 1.17 | 0.027 to 0.059 | 0.015 |
| 3 | 1.91 | 0.007 to 0.023 | 0.001 |
| 4 and out | 3.3 to 4.6 | 0 to 0.003 | 0 |

Past z = 4 the bloom adds no visible light, before or after: the far glow, glare and orb (G4) make the far light. The change calms the bloom between the full star and z = 3.5. A hidden pane stops the frame loop, so the eye never lifts there: measure with the pane shown.

## Summary of Changes

- `starchart/main.js`: the FINAL pass's bloom weight (`uFx1.x`) divides by the base Real light lift. Up close the lift is 1, so close views keep their look. Egg lift pulses (primes, not yet) stay out of the divide.
- Far out the visible glow comes from the far glow, glare and orb, not this bloom: that is G4 in stimming-sl8z.
- No doc line became false.
