---
# stimming-ihvx
title: 'Planetarium: Enceladus and its geysers, a sub-view of Saturn'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T03:24:27Z
updated_at: 2026-12-14T20:11:03Z
parent: stimming-f492
---



Tom, 2026-12-07: 'Lets go to enceladus (with the geysers) and more interesting moons'. Queue after it: Triton, Mimas, Charon (Tom's picks), then Daphnis (stimming-lipr). Own shader file `world/enceladus.ts`; maps baked and preloaded with the boot maps.

## Checklist

- [x] Map: USGS Enceladus Cassini global mosaic 110 m, baked to maps/enceladus.webp; the 2019 shape model's topography baked to maps/enceladus-height.webp
- [x] Tom's yes on the maps (files, source, size, licence)
- [x] world/enceladus.ts: own shader, light tint, heights as bump
- [x] The south pole's geysers: a ray-marched fountain, lit by forward scatter
- [x] Sub-view: WORLDS, MOONS.saturn, true radius, distance, period, locked
- [x] Maps preloaded with the boot maps
- [x] Card and article facts from Wikipedia; photos PIA07758 and PIA20524; CREDITS rows
- [x] Camera cuts: Backlit plumes, Before Saturn
- [x] Tom's yes on the photos, the icon, the geysers and the look
- [x] Toy doc current
- [x] Committed and pushed

## Summary of Changes

- maps/enceladus.webp (USGS Cassini global mosaic, 110 m, 2048 x 1024, 584 KB) and maps/enceladus-height.webp (2019 shape model, 1024 x 512, 33 KB), both centred on longitude 0; the dark-pixel gap check fixed so crater shadows keep their detail.
- world/enceladus.ts: own shader (pale blue-grey to clean snow, Minnaert k 0.9, map detail plus heights as bump) and the south pole's geysers: a ray-marched plume, thin jets that open into slow, massive billows and fade out before the box's top; forward-scatter light; a soft knee keeps it from clipping.
- WORLDS.enceladus, MOONS.saturn, FACTS.enceladus, glyph, FRAME, OPEN_LIT, cuts Backlit plumes (eye north of the ring plane, clear of the rings' edge-on line) and Before Saturn, article with PIA07758 and PIA20524.
- Tom, 2026-12-07: 'nice work', then 'Yes, commit and go to Triton'. The maps now total 12.7 MB, past the 10 MB S-tier top: Tom to decide.
