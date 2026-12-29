---
# stimming-buel
title: 'Planetarium: Charon, a sub-view of Pluto'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T06:22:24Z
updated_at: 2026-12-14T20:08:57Z
parent: stimming-f492
---


Tom, 2026-12-07. Follow docs/guides/planetarium-moon.md. Charon already has a catalog article and photos: check them first. Needs a Pluto ORBITS row; a new SATS row needs Tom's yes for the dot.

Tom, 2026-12-08: 'do charon'. Own shader file `world/charon.ts`; two maps (colour, height) preloaded with the boot maps. The catalog already had the article and photos.

## Checklist

- [x] Map: USGS New Horizons mosaic and DEM baked to maps/charon.webp and charon-height.webp (the unseen south filled, feathered)
- [x] Tom's yes on the map
- [x] Pluto's row in ORBITS; Charon's SATS row (backward, 180 deg); locked spin fixed for backward orbits (moons.ts), Triton's dayH negative
- [x] Tom's yes on the pull-back dot
- [x] world/charon.ts: own shader, red cap in code
- [x] Sub-view: WORLDS, MOONS.pluto, radius, period, locked
- [x] Map preloaded with the boot maps
- [x] Card from Wikipedia; the catalog's article and photos kept
- [x] Camera cuts
- [x] Tom's yes on the icon and the look
- [x] Toy doc current
- [x] Committed and pushed
