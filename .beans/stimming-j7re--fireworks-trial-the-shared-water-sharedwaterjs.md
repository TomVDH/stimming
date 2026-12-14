---
# stimming-j7re
title: 'Fireworks: trial the shared seascape (Ocean card)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-14T00:34:42Z
updated_at: 2026-12-14T00:49:01Z
---

Tom, 2026-12-13: 'i wanna trial bringing our water in as well'. Replace Fireworks' own water waves, Fresnel and glitter with WATER from shared/water.js (wtWaves, wtNormal, wtFresnel, wtGlint), keeping the burst reflections and the mirror camera. A trial: Tom judges the look.

- [x] Map the toy's water shader onto WATER
- [x] Port, keep the mirror and burst lights (swell 0.012, chop 0.16, sets 0.4, times Ripple; glint gain uGlit x 3)
- [x] Check in headless Edge
- [ ] Tom judges the look (far water is a smooth glitter path now, not the old screen-space dashes)

Reverted (Tom, 2026-12-13): wrong module. Tom meant the new Ocean FX card (seascape.ts on ocean.ts), not water.js.
