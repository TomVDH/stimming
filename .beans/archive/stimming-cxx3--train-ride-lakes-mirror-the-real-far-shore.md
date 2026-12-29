---
# stimming-cxx3
title: 'Train Ride: lakes mirror the real far shore'
status: completed
type: task
priority: normal
tags:
    - toy:trainride
created_at: 2026-11-15T08:15:59Z
updated_at: 2026-12-14T20:11:57Z
parent: stimming-6z3j
---


Tom picked item 1 of the fidelity shortlist (2026-11-15).

The lake mirror drew the far shore in one flat green. Lake Zurich showed a plain teal band and hard-edged dark plates mid-lake; the evening Walensee showed no Churfirsten.

## Checklist
- [x] The mirror reads the baked land tiles at the hit: towns, woods, fields, rock, snow
- [x] The mirrored land takes the same light as the land: sun, sky, shadow, night pools
- [x] A soft mirrored skyline: coverage from the ray's depth under the skyline, no hard plates
- [x] The mirror blurs with distance and wave roughness
- [x] Stills before and after: Lake Zurich day and evening, Walensee day, evening, night
- [x] QA: 1280, 375 x 812, 812 x 375; clean console; frame time
- [x] Calm hours: the wind drops at morning (0.75), evening (0.8) and night (0.55); rain brings it back
- [x] Tom checks: merged to main (2026-11-15)

## Notes

- The march now reaches 20 km; at 6.4 km it missed the ridges behind Lake Zurich's far shore.
- One ray with a soft cover replaces two averaged rays.
- Frame time at 1920 x 1200, RTX 3070: equal or lower than before (5 to 7 ms against 6 to 15 ms).
- The Walensee near the line mirrors only the mountain's lower slope: the peaks stand too high for the water in view.

## Summary of Changes

The lake mirror reads the baked land tiles and lights them as the land. A 20 km skyline march sets a soft cover. Calm hours still the lakes. Merged to main as 950c52d.
