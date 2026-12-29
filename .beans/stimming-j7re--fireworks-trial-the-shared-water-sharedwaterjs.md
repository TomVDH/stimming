---
# stimming-j7re
title: 'Fireworks: trial the shared seascape (Ocean card)'
status: todo
type: task
priority: normal
tags:
    - toy:fireworks
created_at: 2026-12-14T00:34:42Z
updated_at: 2026-12-14T00:57:59Z
blocked_by:
    - stimming-94rk
---

Tom, 2026-12-13: 'i wanna trial bringing our water in as well'. Replace Fireworks' own water waves, Fresnel and glitter with WATER from shared/water.js (wtWaves, wtNormal, wtFresnel, wtGlint), keeping the burst reflections and the mirror camera. A trial: Tom judges the look.

- [x] Map the toy's water shader onto WATER
- [x] Port, keep the mirror and burst lights (swell 0.012, chop 0.16, sets 0.4, times Ripple; glint gain uGlit x 3)
- [x] Check in headless Edge
- [ ] Tom judges the look (far water is a smooth glitter path now, not the old screen-space dashes)

Reverted (Tom, 2026-12-13): wrong module. Tom meant the new Ocean FX card (seascape.ts on ocean.ts), not water.js.

Seascape trial 1 (2026-12-13): parked as ____reviews/fireworks-seascape-trial.patch. In the pane the sky went white and the sea black with a jagged edge; with no host hook it also lost the city mirror, burst glitter and sheen. Waits for stimming-94rk (host pass-through in createSeascape), then redo with the mirror on the host hook.
