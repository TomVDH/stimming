---
# stimming-wiul
title: 'Shared waterscape: Buoy Business sea palettes and a seabed'
status: completed
type: feature
created_at: 2026-12-14T02:34:58Z
updated_at: 2026-12-14T02:34:58Z
---

Tom: palettes (north sea, arctic etc.) and 'the seabed simulation for littoral or coastal waters (not doing a shore rn)'; 'YES TO ALL'.

## Summary of Changes

ocean-recipe.ts: SEA_PALETTES (Channel, North Sea, Atlantic, Mediterranean, Arctic, Tropical) and applySeaPalette(). ocean-surface.ts: uScatter (the teal glow, default unchanged), uShallow, uBed, uAbsorb, uBedDepth; with a depth set, the refracted eye ray meets a rolling sand floor with ripples and caustics, lit through absorbing water. FX lab Ocean card: Palette and Seabed rows. Other hosts keep their look: the defaults match the old shader.
