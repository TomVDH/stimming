---
# stimming-wo3e
title: 'Sea: dotted lines fanning from the sea''s centre (lull noise lattice)'
status: in-progress
type: bug
created_at: 2026-12-14T08:42:45Z
updated_at: 2026-12-14T08:42:45Z
---

Tom saw dotted lines that converge on one point, in Disc and Square mode. Cause: rlNoise used fract(p) beside floor(p); on the GPU they disagree on a lattice line, so single pixels read the next cell. The roller offsets w.z are whole numbers, so a lattice line runs through the sea's centre for each roller: a fan. Fix: f = p - i.

- [x] Find the cause (FX lab ocean card, top-down)
- [x] Fix rlNoise
- [x] Check: 131 outlier pixels drop to 2 in the same frame
- [ ] Tom judges
