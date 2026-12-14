---
# stimming-sa63
title: 'Shared waterscape: revert to the sea Tom approved'
status: completed
type: bug
created_at: 2026-12-14T02:45:14Z
updated_at: 2026-12-14T02:45:14Z
---

Tom, 2026-12-14: 'those swells suck -- you actually regressed on our ocean shader we had before ... it still looks milky'.

## Summary of Changes

The sea surface, recipe, waterscape, Ocean card glue and card rows return to 64b959ba7 (the rename and the demo crest spray stay). Reverted: the milky pass (2d458e13d), the roller lulls (9b43987c1), palettes and seabed (0e4152616), wind and swells (df422b15a), the glint rows (b08ee44b3). Each comes back one at a time, checked against this base, with Tom's yes.
