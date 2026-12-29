---
# stimming-gbta
title: 'Planetarium: Dione, a sub-view of Saturn'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T03:16:57Z
updated_at: 2026-12-14T20:10:59Z
parent: stimming-f492
---



Tom, 2026-12-07: 'Go' (Dione after Rhea; Daphnis after it). Own shader file `world/dione.ts`; map baked and preloaded with the boot maps.

## Checklist

- [x] Map: USGS Dione Cassini-Voyager global mosaic 154 m, baked to maps/dione.webp (orientation checked on Aeneas, Palatine Chasmata and Amata)
- [x] Tom's yes on the map (file, source, size, licence)
- [x] world/dione.ts: own shader, light tint
- [x] Sub-view: WORLDS, MOONS.saturn, true radius, distance, period, locked
- [x] Map preloaded with the boot maps
- [x] Card and article facts from Wikipedia; photos PIA12729 and PIA17200; CREDITS rows
- [x] Camera cuts
- [x] Tom's yes on the photos, the icon and the look
- [x] Toy doc current
- [x] Committed and pushed

## Summary of Changes

- maps/dione.webp: USGS Cassini-Voyager global mosaic, 154 m, 2048 x 1024 (548 KB, quality 70), centre longitude 0 so no turn (Aeneas, Palatine Chasmata and Amata checked), smooth polar patches filled with borrowed real detail.
- world/dione.ts: own shader; light neutral tint; Minnaert k 0.9; bump 0.2. Preloaded with the boot maps.
- WORLDS.dione, MOONS.saturn, FACTS.dione, glyph, FRAME, OPEN_LIT, cuts Cassini portrait and Before Saturn, article with PIA12729 and PIA17200.
- Tom, 2026-12-07: 'Yes, commit Dione'. The maps now total 12.1 MB, past the 10 MB S-tier top: Tom to decide.
