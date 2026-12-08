---
# stimming-buel
title: 'Planetarium: Charon, a sub-view of Pluto'
status: in-progress
type: task
priority: normal
created_at: 2026-12-08T06:22:24Z
updated_at: 2026-12-08T07:04:51Z
parent: stimming-f492
---

Tom, 2026-12-07. Follow docs/guides/planetarium-moon.md. Charon already has a catalog article and photos: check them first. Needs a Pluto ORBITS row; a new SATS row needs Tom's yes for the dot.

Tom, 2026-12-08: 'do charon'. Own shader file `world/charon.ts`; two maps (colour, height) preloaded with the boot maps. The catalog already had the article and photos.

## Checklist

- [x] Map: USGS New Horizons mosaic and DEM baked to maps/charon.webp and charon-height.webp (the unseen south filled, feathered)
- [ ] Tom's yes on the map (file, source, size, licence)
- [x] Pluto's row in ORBITS; Charon's SATS row (backward, 180 deg); locked spin fixed for backward orbits (moons.ts), Triton's dayH negative
- [ ] Tom's yes on the pull-back dot
- [x] world/charon.ts: own shader, red cap in code
- [x] Sub-view: WORLDS, MOONS.pluto, radius, period, locked
- [x] Map preloaded with the boot maps
- [x] Card from Wikipedia; the catalog's article and photos kept
- [x] Camera cuts
- [ ] Tom's yes on the icon and the look
- [x] Toy doc current
- [ ] Committed and pushed
