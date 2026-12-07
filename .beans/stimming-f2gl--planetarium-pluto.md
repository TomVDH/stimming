---
# stimming-f2gl
title: 'Planetarium: Pluto'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T05:11:39Z
updated_at: 2026-12-07T07:39:42Z
parent: stimming-f492
---

A Dwarf in Planetarium (Tom, 2026-12-06). Its heart. No moons yet.

## Checklist

- [x] WorldId, WORLDS, ORDER entry in its tray group; true radius, tilt, spin
- [x] Facts and article text, checked against Wikipedia
- [x] A tray glyph
- [x] Surface by the hybrid rule; guide map only with Tom's yes and a CREDITS.md row
- [x] Two camera cuts (view/cuts.ts)
- [x] Toy doc rows; build; tsc shows no Pluto errors; WebGPU checked live
- [ ] Check ?gl (the WebGL2 fallback) draws the same picture
- [x] Tom judges it live, then commit and push

## Notes

Tom, 2026-12-07: "Mosaic only", then "Good, commit". The map is the USGS New Horizons mosaic, grey, 2048 x 1024, 175 KB; the unseen south is filled; the tint is in code. Haze comes later as its own change.
