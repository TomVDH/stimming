---
# stimming-6qcj
title: 'Planetarium: Ganymede, a sub-view of Jupiter'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T02:02:13Z
updated_at: 2026-12-14T20:10:08Z
parent: stimming-f492
---



Tom, 2026-12-07: 'Go' (Ganymede after Europa; Callisto comes after his yes). Own shader file `world/ganymede.ts`; map baked and preloaded with the boot maps.

## Checklist

- [x] Map: USGS Ganymede Voyager-Galileo SSI colour mosaic 1,435 m, baked to maps/ganymede.webp (orientation checked on Tros and Gula)
- [x] Tom's yes on the map (file, source, size, licence)
- [x] world/ganymede.ts: own shader, light tint on the colour map
- [x] Sub-view: WORLDS, MOONS.jupiter, true radius, distance, period, locked
- [x] Map preloaded with the boot maps
- [x] Card and article facts from Wikipedia; photos PIA00716 and PIA24681; CREDITS rows
- [x] Camera cuts
- [x] Tom's yes on the photos, the icon and the look
- [x] Toy doc current
- [x] Committed and pushed

## Summary of Changes

- maps/ganymede.webp: USGS Voyager-Galileo SSI colour mosaic, 1,435 m, 2048 x 1024 (282 KB), longitude 0 centred (Tros and Gula checked), tile outlines removed, blank poles filled from nearby tones plus the fine detail of real mid-latitude ground, seam column blended.
- world/ganymede.ts: own shader; the map's colour pushed 1.25 from grey and leaned 18 % warm; Minnaert k 0.9; bump 0.3. Preloaded with the boot maps.
- WORLDS.ganymede, MOONS.jupiter, FACTS.ganymede, glyph, FRAME, OPEN_LIT, cuts Galileo portrait and Before Jupiter, article with PIA00716 and PIA24681.
- Tom, 2026-12-07: 'Yes, commit Ganymede'. The maps now total 10.8 MB, past the 10 MB S-tier top: Tom to decide.
