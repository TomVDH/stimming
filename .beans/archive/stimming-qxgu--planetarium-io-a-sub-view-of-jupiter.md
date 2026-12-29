---
# stimming-qxgu
title: 'Planetarium: Io, a sub-view of Jupiter'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T05:27:15Z
updated_at: 2026-12-14T20:11:09Z
parent: stimming-f492
---


Io: the most volcanic body known, sulphur plains and plumes. Tom, 2026-12-06: 'io for jupiter'. Jupiter is committed (bc651427); planetarium-jupiter gave Io's hunks to this session. Plan for all four Galilean moons: docs/plans/planetarium-galilean.md (draft, waits for Tom's yes).

## Checklist

- [x] Sub-view: true radius, distance and period; locked where true
- [x] Opens from its world's Moons ribbon
- [x] Surface: guide map (Tom's yes per file, CREDITS.md row) with procedural detail, or procedural only
- [x] Card and article facts in facts.ts and articles.ts, checked against Wikipedia
- [x] Camera cuts, if the cuts test asks
- [x] Tom judges it live
- [x] Toy doc current
- [x] Committed and pushed

- Tom, 2026-12-06: 'io with the volcanos and spray etc'. Io's look takes volcanic plumes: Pele's and Prometheus's umbrella plumes, lit on the limb, after Galileo's and New Horizons' photographs.

- 2026-12-07: built, not committed. SATS.jupiter (four points), WORLDS.io, MOONS.jupiter, FACTS.io, glyph, FRAME, cuts Galileo portrait and Before Jupiter, OPEN_LIT io, world/io.ts procedural placeholder. Waits for Tom's yes on the USGS colour mosaic (Io_GalileoSSI-Voyager_Global_Mosaic_ClrMerge_1km.tif, 196.6 MB, public domain).

- 2026-12-07: Tom: 'Yes, fetch it'. maps/io.webp: the USGS colour merge mosaic scaled to 2048 x 1024 (223 KB); gain 1.9, tint (1, 1.16, 0.68) toward Galileo's true-colour disc. Cuts checked: Galileo portrait (eye 7 radii), Before Jupiter. WebGL2 draws the same. CREDITS row and toy doc go in with the commit.

## Summary of Changes

- Jupiter's four big moons as points (SATS.jupiter, tints in points.ts).
- Io's sub-view: WORLDS.io, MOONS.jupiter, FACTS.io, glyph, FRAME, OPEN_LIT, cuts Galileo portrait and Before Jupiter.
- world/io.ts: the USGS colour mosaic (maps/io.webp), lifted 1.9 times and tinted toward Galileo's true colour; Minnaert's law.
- Tom, 2026-12-07: 'io looks good'. The plumes moved to stimming-5gax.
