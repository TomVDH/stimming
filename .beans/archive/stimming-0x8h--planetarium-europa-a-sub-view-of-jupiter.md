---
# stimming-0x8h
title: 'Planetarium: Europa, a sub-view of Jupiter'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T01:39:11Z
updated_at: 2026-12-14T20:10:31Z
parent: stimming-f492
---


Tom, 2026-12-07: 'I'd like to first take the jovian moons -- one by one'; 'Let's start with Europa'. Its own shader file (Tom: 'keep separate shaders per planet for now'); the map baked and preloaded with the boot maps (Tom: 'bake and pre-load textures as part of this toy's loading practice').

## Checklist

- [x] Map: USGS Europa Voyager-Galileo SSI global mosaic 500 m, baked to maps/europa.webp (Tom's yes on file, source, size, licence)
- [x] world/europa.ts: own shader, tinted toward Galileo's true colour
- [x] Sub-view: WORLDS, MOONS.jupiter, true radius, distance, period, locked
- [x] Map preloaded with the boot maps
- [x] Card and article facts, checked against Wikipedia; photos; CREDITS.md row
- [x] Camera cuts
- [x] Tom judges it live
- [x] Toy doc current
- [x] Committed and pushed

First light for Europa waits for a later pass (not asked yet).

## Summary of Changes

- maps/europa.webp: USGS Voyager-Galileo SSI global mosaic, 500 m, baked with vips to 2048 x 1024 (371 KB), longitude 0 centred, south pole filled (Pwyll checked in place).
- world/europa.ts: own shader; grey tinted red-brown, tan and ice; Minnaert k 0.85; bump from the map's fine detail. Preloaded with the boot maps.
- WORLDS.europa, MOONS.jupiter, FACTS.europa, glyph, FRAME, OPEN_LIT, cuts Galileo portrait and Before Jupiter, article with photos PIA19048 and PIA00459.
- Tom, 2026-12-07: 'Go to all' (map, photos, look).
