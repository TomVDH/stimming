---
# stimming-we09
title: 'Planetarium: Venus'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T05:11:39Z
updated_at: 2026-12-14T20:06:11Z
parent: stimming-f492
---


A Rocky world in Planetarium (Tom, 2026-12-06). It turns backward. It shows its cloud deck.

## Checklist

- [x] WorldId, WORLDS, ORDER entry in its tray group; true radius, tilt, spin
- [x] Facts and article text, checked against Wikipedia (card rows here; article text by the plan session, 534681b7)
- [x] A tray glyph
- [x] Surface by the hybrid rule; guide map only with Tom's yes and a CREDITS.md row (no map exists: procedural)
- [x] Two camera cuts (view/cuts.ts)
- [x] Toy doc rows; build and check 0 errors; ?gl and ?gpu
- [x] Tom judges it live, then commit and push

## Notes

- No public-domain cloud-top map exists (NASA, USGS); the deck is procedural, as the giants'.
- The globe turns with the equator's cloud tops (4.45 d, backward), so the deck moves at its true rate; the card keeps the 243 d day.
- Step 1: the cloud deck (cream, the dark Y, chevron streaks, white polar hoods). Step 2: its air (`world/airshell.ts`, `world/airlooks.ts`): Rayleigh and Mie, ray-marched, in the planet's shadow.

## Summary of Changes

- Venus in the tray under Rocky: true radius and tilt, the globe turning backward with the cloud tops (4.45 d); card facts; glyph; two cuts. Committed in cbab0d46.
- The cloud deck in code: cream profile, dark Y, chevron streaks on two phases, polar hoods and collar.
- Thin air for any world with a row in `AIR_LOOKS`: one shell, Rayleigh and Mie, marched along each sight line, cut by the planet's shadow. Venus has the first row. Ring of light moves to 30 radii behind, the Sun just hidden. Tom: 'Looks right, commit'.
