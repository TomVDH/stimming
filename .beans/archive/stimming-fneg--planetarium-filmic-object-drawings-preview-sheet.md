---
# stimming-fneg
title: 'Planetarium: filmic object drawings, preview sheet'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T05:02:47Z
updated_at: 2026-12-14T20:08:52Z
---


Tom, 2026-12-07: high fidelity, filmic Villeneuvian drawings for all 24 worlds, in a noindex preview sheet first. Round 1 of 3 (Star Chart, Deep Field follow once the look is approved). Gemini's sheet is discarded and rebuilt from scratch.

Files: planetarium/icons-preview.html, planetarium/src/drawings.ts, ui/bar.ts (the tray item and the bar label only; another session holds other bar.ts changes), docs/toys/planetarium.md (one row).

- [x] Shared look: one key light, terminator, dark night side, limb rim, air glow crescents
- [x] 24 worlds, each with its chip-scale identifying mark
- [x] Three scales: hero, tray tile, 18px chip; unique defs ids per instance
- [x] Tom reviews on port 8000 ("looks decent")

## In the toy (Tom, 2026-12-07: "put the planetarium ones in as well")

- [x] planetarium/src/drawings.ts from the sheet's kit
- [x] ui/bar.ts: the tray and the bar show the drawings, all one size; the mono glyphs are the fallback
- [x] Each drawing fades out before its box edge

## Summary of Changes

- 24 filmic world drawings (one key light, terminator, rim, air, worlds drawn on the sphere) are the Planetarium tray and bar icons, all at one size.
- Committed with --hunks: only this bean's lines in bar.ts and the doc.
