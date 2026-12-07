---
# stimming-jin6
title: 'Planetarium: Titan, a sub-view of Saturn'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T05:27:15Z
updated_at: 2026-12-07T06:25:27Z
parent: stimming-f492
---

Titan: orange haze over methane lakes. Tom, 2026-12-06: 'titan for saturn'.

## Checklist

- [x] Sub-view: true radius, distance and period; locked where true
- [x] Opens from its world's Moons ribbon
- [x] Surface: the procedural haze; under Near IR, Cassini's 938 nm map, PIA19658 (Tom, 2026-12-06: 'Yes, fetch it'; CREDITS.md row)
- [x] Card and article facts in facts.ts and articles.ts, checked against Wikipedia
- [x] Camera cuts, if the cuts test asks: Before Saturn, Cassini portrait
- [x] The eye rides the orbit: Saturn holds a spot in the frame (Tom, 2026-12-06: 'Ride the orbit')
- [x] Tom judges it live (2026-12-06: 'Good, commit')
- [x] Toy doc current
- [x] Committed and pushed

## Notes

- The haze hides the ground in visible light, so the first look is procedural: the orange disc, Minnaert's limb, faint bands. No guide map yet.
- Next look steps, one at a time for Tom: the haze shell (blue detached layer, the backlit ring), then a faint ground through the haze if Tom wants it (Cassini ISS 938 nm map needs his yes).

- Tom, 2026-12-06: 'do we have the geography of titan? ... with the filters we can peer beneath its clouds -- same for venus'. Proposed: Cassini's 938 nm global map (USGS, public domain; download needs Tom's yes and a CREDITS.md row). The Filter is a post pass on RGB, so Titan's material needs its own hook: under Near IR the haze thins and the ground shows. Venus (stimming-we09, another session's venus.ts): Magellan's radar map, and the hot ground's glow on the night side near 1 micron.

- Near IR seams blended (Tom: 'can the near IR stiches be blended'): a gradient rebuild of the TIFF; no-data patches clear to haze. Next, its own change: sun glint on the northern seas.
