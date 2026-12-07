---
# stimming-we09
title: 'Planetarium: Venus'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T05:11:39Z
updated_at: 2026-12-07T05:23:11Z
parent: stimming-f492
---

A Rocky world in Planetarium (Tom, 2026-12-06). It turns backward. It shows its cloud deck.

## Checklist

- [x] WorldId, WORLDS, ORDER entry in its tray group; true radius, tilt, spin
- [ ] Facts and article text, checked against Wikipedia
- [x] A tray glyph
- [ ] Surface by the hybrid rule; guide map only with Tom's yes and a CREDITS.md row
- [x] Two camera cuts (view/cuts.ts)
- [ ] Toy doc rows; build and check 0 errors; ?gl and ?gpu
- [ ] Tom judges it live, then commit and push

## Notes

- No public-domain cloud-top map exists (NASA, USGS); the deck is procedural, as the giants'.
- The globe turns with the equator's cloud tops (4.45 d, backward), so the deck moves at its true rate; the card keeps the 243 d day.
- Step 1: the cloud deck (cream, the dark Y, chevron streaks, white polar hoods). Step 2: the haze ring (`world/haze.ts`), after Tom judges step 1.
