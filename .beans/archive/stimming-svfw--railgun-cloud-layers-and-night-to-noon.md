---
# stimming-svfw
title: 'Railgun: cloud layers and night-to-noon'
status: completed
type: task
priority: normal
tags:
    - toy:railgun
created_at: 2026-11-10T10:00:17Z
updated_at: 2026-12-14T20:11:01Z
parent: stimming-f793
---


Tom (2026-11-10): more scale with cloud layers at several heights and distances that light up and respond to the hit; a wider time-of-day range.

- [x] Time slider: night (sun -14°) to noon (60°); palette table; moon key; stars at night; new store key
- [x] Cirrus on a real 9 km plane with world positions
- [x] Low cumulus cards 15-40 km out over the mesas
- [x] One towering cell with an anvil, 40-60 km out
- [x] Hit light: a point light at the hit; distance and facing; silver lining
- [x] Shock front: one shell; condensation rim; noise pushed outward
- [x] Stills night/dusk/noon, before and after a hit; 30 fps; clean console
- [x] Commit through tools/commit.sh
- [x] Tom's verdict on the clouds and the time range (2026-11-10: looks good)
- [x] At the railgun-shot merge: read its new blast light (uBlast) in cloudHit; the cloud shock follows the drawn shell, 1.4 R + 36 km (1 - e^(-t/9))

## Sky turn and Reset (2026-11-10)

- [x] The sky turns about a tilted pole (latitude 30°): the sun path, the moon (6 h behind, low south) and the stars ride it; the dusk sun keeps its first bearing
- [x] Reset (R): an 8 s timelapse that runs from a day in 4 s to about ten a second, cirrus drift, clouds boil, a rising whoosh; a white cut lands the toy at its start; reduced motion gets a plain cut
- [ ] Tom's verdict on the spin
