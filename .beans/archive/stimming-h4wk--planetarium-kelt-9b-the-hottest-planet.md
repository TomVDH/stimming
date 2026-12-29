---
# stimming-h4wk
title: 'Planetarium: KELT-9b, the hottest planet'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T05:12:28Z
updated_at: 2026-12-14T20:08:20Z
parent: stimming-f492
---


Tom, 2026-12-06: 'lets get s ubsession to produce 4 of these' (The extremes, docs/plans/planetarium-roster.md). Its day side is hotter than many stars. Light from KELT-9, a hot blue-white star.

- [x] Tray entry, in the group Tom picks (Far worlds)
- [x] Card and article facts, checked against Wikipedia and the NASA Exoplanet Archive; place names its star
- [x] Orbit mark shows its own system
- [x] Light from its own star, in the star's true colour
- [x] Procedural look from what is measured
- [x] Two camera cuts
- [x] Tom judges it live (A: the Sun's light as white; star disc and orbit mark approved)
- [x] Toy doc current
- [x] Committed and pushed

## Summary of Changes

KELT-9b is the first far world, in the tray's Far worlds group. New files: `world/stars.ts` (KELT-9; black-body colour with the Sun as white), `world/farmath.ts` (heat and penumbra), `world/locked.ts` (the locked hot world's TSL look), `world/far.ts` (the far worlds), `ui/farorbit.ts` (the orbit mark). The Sun pass takes a far world's star: true size, colour, limb. Facts, article, two cuts, glyph. Test: `tests/planetarium-far.test.mjs`.
