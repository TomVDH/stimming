---
# stimming-tzlf
title: 'Terrarium: dark indigo discs on the glass during a mist'
status: in-progress
type: bug
priority: normal
created_at: 2026-12-24T11:46:21Z
updated_at: 2026-12-24T11:47:27Z
---

Seen 2026-12-24 on Standard: one or two beads draw as dark indigo discs while the jar is misted.

Cause: the wet moss writes negative light into the garden picture (down to -4.5 in green, a few pixels a frame). The glass pass spreads each such pixel into a dark disc through the bokeh picture and the bead lenses.

- [x] Floor the moss light at zero in terrarium/garden.js
- [x] No negative pixel in the garden picture during a mist (14 frames read, wake 0 to 0.89; before: 8 pixels, down to -4.5)
- [ ] Tom looks
