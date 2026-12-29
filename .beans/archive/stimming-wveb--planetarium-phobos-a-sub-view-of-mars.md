---
# stimming-wveb
title: 'Planetarium: Phobos, a sub-view of Mars'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T05:27:15Z
updated_at: 2026-12-14T20:11:33Z
parent: stimming-f492
---


Phobos: a lumpy grey moon with the Stickney crater; a shape, not a sphere. Tom, 2026-12-06: 'phobos for mars'. Waits for Mars.

## Checklist

- [x] Sub-view: true radius, distance and period; locked where true
- [x] Opens from its world's Moons ribbon
- [x] Surface: guide map (Tom's yes per file, CREDITS.md row) with procedural detail, or procedural only (procedural)
- [x] Card and article facts in facts.ts and articles.ts, checked against Wikipedia
- [x] Camera cuts, if the cuts test asks
- [x] Tom judges it live (2026-12-07: "Good, commit")
- [x] Toy doc current
- [x] Committed and pushed

- Mars is committed (5a7ce898, planetarium-five-worlds). MOONS has no mars entry: add it with Phobos. Mars's colour map and AIR_LOOKS row may still change there; the moon lines do not.

## Summary of Changes

- `world/phobos.ts`: the lumpy shape on the CPU (radii 12.95, 11.30, 9.16 km; Stickney and 16 named craters at Wikipedia's places; 40 more; slow swells). Small craters and grooves are a shader bump that fades by pixel size. Dark dust, Lommel-Seeliger.
- Phobos and Deimos in `SATS.mars`; dark grey points.
- Card rows, tray glyph, FRAME, `MOONS.mars`.
- Cuts: HiRISE and Before Mars, in Mars's frame. A cut's `noon` spot replaces the glint step; Titan's glint cut uses it.
- Phobos opens with Mars lit behind it (Tom: "Yes, open lit"): `OPEN_LIT` in moonview.ts.
- Checked in WebGPU and WebGL2.
