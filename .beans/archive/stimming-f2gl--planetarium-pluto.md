---
# stimming-f2gl
title: 'Planetarium: Pluto'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T05:11:39Z
updated_at: 2026-12-14T20:07:02Z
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
- [x] Check ?gl (the WebGL2 fallback) draws the same picture
- [x] Tom judges it live, then commit and push

## Notes

Tom, 2026-12-07: "Mosaic only", then "Good, commit". The map is the USGS New Horizons mosaic, grey, 2048 x 1024, 175 KB; the unseen south is filled; the tint is in code. Haze comes later as its own change.

## Summary of Changes

Pluto is in the tray, in a new Dwarfs group: true radius, backward tilt and day, card facts, a heart glyph, and the cuts New Horizons and Looking back. Its surface is the USGS New Horizons mosaic, grey, with the unseen south filled and the tint in code. Committed as 7cfd813a. ?gl draws the same picture as WebGPU on the default view and both cuts, with no console errors.
