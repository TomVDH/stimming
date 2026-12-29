---
# stimming-ltz6
title: 'Star Chart: pair 10, Earendel and Mothra rings; MoM-z14 smudge'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T06:40:01Z
updated_at: 2026-12-14T20:07:25Z
parent: stimming-e35i
---


Pair 10 of the two-by-two fix order in stimming-4vft (Tom, 2026-12-06: 'Yes, pair 10').

Fix #17: Earendel and Mothra: thin concentric circle lines cross the field and read as drawn rings; both scenes look alike. Remove the ring lines; one long red arc for Earendel.
Fix #19: MoM-z14's full view is an empty starfield; the red smudge does not show at 800 x 600. Make it a visible red smudge with a soft glow.

- [x] Earendel and Mothra: no ring lines
- [x] Earendel: one long red Sunrise Arc
- [x] MoM-z14: a visible red smudge with a soft glow
- [x] Tom judges both live
- [x] Commit through tools/commit.sh

## Summary of Changes

- The ring lines were lensed deep-field arclets: galaxies near the lens axis stretch into long arcs that line up as circles. `deepField` takes the lens axis (`ctr`) and fades galaxies 12 to 30 of their sizes off it. The Einstein Cross passes none.
- Earendel's host is long and thin across the axis (scale 0.035 D, axis ratio 0.25), so it images as one long red arc through the star; the inner counter-image and its knots are dimmed to 0.12.
- MoM-z14's smudge scale 0.005 D to 0.016 D, with a soft red glow (0.5, scale 0.05 D).
- Tom, 2026-12-06: 'Good, commit pair 10'.
