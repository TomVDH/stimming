---
# stimming-ebj6
title: 'Planetarium: the nearest zoom frames the globe on ringed worlds'
status: completed
type: bug
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T09:42:45Z
updated_at: 2026-12-14T20:07:44Z
---


Tom, 2026-12-07: 'closer zoom STILL isnt integrated'. On Saturn the nearest orbit stop scaled the ring box, so the globe stopped at about 0.6 of the stage. The stop now frames the globe on every world.

- [x] orbitScale takes the box over the globe
- [x] Test and doc
- [x] Tom's wrap-up order: 'wrap up completely (finish) and merge as well and push'

## Summary of Changes

The orbit's nearest stop frames the globe on every world, so Saturn closes in from x2.1 to x4.6 by the stage's shape. The doc restores the zoom, sound row and parked-voices lines that a7cf7990 dropped.
