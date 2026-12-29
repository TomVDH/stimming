---
# stimming-tzlf
title: 'Terrarium: dark indigo discs on the glass during a mist'
status: completed
type: bug
priority: normal
tags:
    - toy:terrarium
created_at: 2026-12-24T11:46:21Z
updated_at: 2026-12-24T18:45:48Z
---

Seen 2026-12-24 on Standard: one or two beads draw as dark indigo discs while the jar is misted.

Cause: the wet moss writes negative light into the garden picture (down to -4.5 in green, a few pixels a frame). The glass pass spreads each such pixel into a dark disc through the bokeh picture and the bead lenses.

- [x] Floor the moss light at zero in terrarium/garden.js
- [x] No negative pixel in the garden picture during a mist (14 frames read, wake 0 to 0.89; before: 8 pixels, down to -4.5)
- [x] Tom looks (2026-12-24: clean)

## Summary of Changes

The moss light in terrarium/garden.js has a floor at zero, next to its ceiling. The garden picture holds no negative pixel during a mist, so the glass pass draws no dark disc. Commit e413a7862.
