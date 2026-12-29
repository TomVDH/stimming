---
# stimming-csvm
title: 'Planetarium: Callisto, a sub-view of Jupiter'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T02:19:46Z
updated_at: 2026-12-14T20:07:23Z
parent: stimming-f492
---



Tom, 2026-12-07: 'Let's start with Callisto now to round off the 4 Jovian moons'. Own shader file `world/callisto.ts`; map baked and preloaded with the boot maps.

## Checklist

- [x] Map: USGS Callisto Voyager-Galileo SSI global mosaic 1 km, baked to maps/callisto.webp (orientation checked on Asgard and Valhalla; flat and blank patches filled with real detail)
- [x] Tom's yes on the map (file, source, size, licence)
- [x] world/callisto.ts: own shader, tinted toward Galileo's true colour
- [x] Sub-view: WORLDS, MOONS.jupiter, true radius, distance, period, locked
- [x] Map preloaded with the boot maps
- [x] Card and article facts from Wikipedia; photos PIA03456 and PIA00457; CREDITS rows
- [x] Camera cuts
- [x] Tom's yes on the photos, the icon and the look
- [x] Toy doc current
- [x] Committed and pushed

## Summary of Changes

- maps/callisto.webp: USGS Voyager-Galileo SSI global mosaic, 1 km, 2048 x 1024 (286 KB), longitude 0 centred (Asgard and Valhalla checked), blank poles and flat low-resolution patches filled with borrowed real detail, seam column blended.
- world/callisto.ts: own shader; brown-grey, mid grey and frost tint; Minnaert k 0.8; bump 0.4. Preloaded with the boot maps.
- WORLDS.callisto, MOONS.jupiter, FACTS.callisto, glyph, FRAME, OPEN_LIT, cuts Voyager portrait and Before Jupiter, article with PIA03456 and PIA00457.
- Tom, 2026-12-07: 'Proceed'. The maps now total 11.1 MB, past the 10 MB S-tier top: Tom to decide.
