---
# stimming-i2aw
title: 'Sea mesh: a Square mode beside the Disc, and a horizon curve'
status: completed
type: feature
created_at: 2026-12-14T06:59:02Z
updated_at: 2026-12-14T06:59:02Z
---

Tom, 2026-12-14: 'why do we have a spherical sea -- can't it be a curved massive square (to convey horizon)'; 'lets keep both modes -- they may have merit'.

## Summary of Changes

- shared/ocean-surface.ts: squareMesh(), nested square levels, 128 cells across, 0.25 m cells at level 0, each level twice as coarse, 12 levels out to 32.8 km. Cells against a finer level fan from their edge midpoint, so no T-junction cracks. Checked: no open inner edges, one winding, no degenerate triangles. uCurve in the vertex shader: the water drops by distance squared times uCurve.
- shared/waterscape.ts: set({ square, curve }). The square follows the eye, snapped to SQUARE_SNAP (8 m), so levels with cells of 8 m or less stay fixed on the water. The disc stays the default. Curve uses the earth's radius.
- FX lab Ocean card: Sea mesh (Disc, Square) and a Horizon curve check, in View.
Checked: build, 19 sea tests, no console errors in either mode. Sea v25.
