---
# stimming-pp52
title: 'Planetarium: Miranda, a sub-view of Uranus'
status: draft
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T05:27:15Z
updated_at: 2026-12-14T20:12:46Z
parent: stimming-f492
---


Miranda: a patchwork world with Verona Rupes. Tom, 2026-12-06: 'one for uranus'. The pick needs Tom's yes. Waits for Uranus's commit.

## Checklist

- [ ] Sub-view: true radius, distance and period; locked where true
- [ ] Opens from its world's Moons ribbon
- [ ] Surface: guide map (Tom's yes per file, CREDITS.md row) with procedural detail, or procedural only
- [ ] Card and article facts in facts.ts and articles.ts, checked against Wikipedia
- [ ] Camera cuts, if the cuts test asks
- [ ] Tom judges it live
- [ ] Toy doc current
- [ ] Committed and pushed

## Notes

- Uranus turns backward (dayH < 0, tilt 82.23 at the IAU north pole). satAt runs prograde about +y, so Miranda's orbit and lock need the world's turn sign, Math.sign(dayH) (planetarium-saturn, 2026-12-06).
- points.ts keeps names off a ring box of 2.35 world radii (Saturn's); Uranus's rings reach about 2.0.
