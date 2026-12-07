---
# stimming-r8gv
title: 'Star Chart: bake the star surface''s still fields'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T00:58:31Z
updated_at: 2026-12-07T01:02:02Z
parent: stimming-e35i
---

Tom, 2026-12-06: bake all the low-risk live parts, one at a time; skip the black hole paths (high risk). Bake 1 of 4.

The surface shader runs about 35 value-noise calls and two cell passes per pixel. Four fbm fields depend only on the surface point: two warp axes and the two filament fields. Bake them per star into a 512 cube map (RGBA16F); the rest stays live.

- [x] SBAKE shader and cube map, rebaked when the star's uTex.y changes
- [x] SKY reads the bake; live path kept behind a Dev toggle for A/B
- [x] QA: baked against live, mean pixel difference, three stars
- [ ] Tom judges live
- [x] Doc line in docs/toys/starchart.md

QA, 2026-12-06: Sun, Procyon and Betelgeuse at the long lens and the full view. Baked against live: mean 0.15 to 0.27 of 255, max 5; the frame-to-frame floor is 0.08 to 0.19.
