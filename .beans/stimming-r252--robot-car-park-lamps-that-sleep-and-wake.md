---
# stimming-r252
title: 'Robot car park: lamps that sleep and wake'
status: completed
type: task
priority: normal
tags:
    - toy:carpark
created_at: 2026-12-23T21:13:24Z
updated_at: 2026-12-23T21:17:31Z
parent: stimming-i9j0
---

Tom, 2026-12-23: "the lights go off in the parking after a while -- default is not all lights on -- how shall we do the lights"

- [x] Tom picks how the lamps work: motion sensors
- [x] Build it; the still page asks for no frames

## Summary of Changes

- `src/sensors.ts` says which lamps are on: about 1 in 12 at rest, the boxes round the pointed car, the bays that a turn passes, and the light that goes with the chosen car.
- Woken lamps go off bay by bay, 20 s after the last touch. A timer does this, so the still page asks for no frames.
- Three Dev rows set the share at rest and the two times.
