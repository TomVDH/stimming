---
# stimming-wtqf
title: 'Planetarium: Mercury'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T02:37:32Z
updated_at: 2026-12-14T20:08:15Z
parent: stimming-f492
---


A new Rocky world in Planetarium, first in the tray order. Beyond the MVP (Tom asked, 2026-12-06).

## Checklist

- [x] WorldId, WORLDS, ORDER: Mercury first among the Rocky worlds
- [x] Facts: the card and article rows (NASA fact sheet)
- [x] A tray glyph: a small cratered body
- [x] A short article text (the plan session, 534681b7)
- [x] Airless and cratered, in the Moon's family: Lommel-Seeliger dust, relief
- [x] A real guide map: ask Tom first (file, source, size, licence); a CREDITS.md row (Tom: 'Yes, both')
- [x] Toy doc rows; build and check 0 errors; WebGPU checked live (?gl and the phone sizes not run: the pane is hidden)
- [x] Tom's yes, then commit and push (Tom: 'Looks right, commit')

## Summary of Changes

Mercury stands first under Rocky: 2,439.7 km, tilt 0.034°, day 58.646 d. The colour is the USGS MDIS 3-colour mosaic, toned to a warm grey (contrast 0.45 in log, 35 % of its colour, mean luminance 0.28). The relief is a normal map from the USGS MESSENGER DEM v2. Lommel-Seeliger shading. Card rows, a glyph, two cuts (MESSENGER; Toward the pole). New file: `planetarium/src/world/mercury.ts`; maps `mercury-colour.webp`, `mercury-normal.webp` (2.6 MB).
