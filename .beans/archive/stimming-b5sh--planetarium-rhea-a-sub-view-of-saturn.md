---
# stimming-b5sh
title: 'Planetarium: Rhea, a sub-view of Saturn'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T02:44:12Z
updated_at: 2026-12-14T20:07:19Z
parent: stimming-f492
---



Tom, 2026-12-07: 'Go' (Rhea first of the Saturn moons: Rhea, Dione, Tethys, Mimas, Iapetus, one per commit). Own shader file `world/rhea.ts`; map baked and preloaded with the boot maps.

## Checklist

- [x] Map: USGS Rhea Cassini-Voyager global mosaic 417 m, baked to maps/rhea.webp (orientation checked by eye against Tirawa and Inktomi: the map is relief-shaded, so the check is weak)
- [x] Tom's yes on the map (file, source, size, licence)
- [x] world/rhea.ts: own shader, light tint
- [x] Sub-view: WORLDS, MOONS.saturn, true radius, distance, period, locked
- [x] Map preloaded with the boot maps
- [x] Card and article facts from Wikipedia; photos PIA08307 and PIA17155; CREDITS rows
- [x] Camera cuts
- [x] Tom's yes on the photos, the icon and the look
- [x] Toy doc current
- [x] Committed and pushed

## Summary of Changes

- maps/rhea.webp: USGS Cassini-Voyager global mosaic, 417 m, 2048 x 1024 (405 KB), longitude 0 centred (relief-shaded source, orientation check weak), smooth polar patches filled with borrowed real detail.
- world/rhea.ts: own shader; light neutral tint; Minnaert k 0.9; bump 0.25. Preloaded with the boot maps.
- WORLDS.rhea, MOONS.saturn, FACTS.rhea, glyph, FRAME, OPEN_LIT, cuts Cassini portrait and Before Saturn, article with PIA08307 and PIA17155.
- Tom, 2026-12-07: 'ok'. The maps now total 11.5 MB, past the 10 MB S-tier top: Tom to decide.
