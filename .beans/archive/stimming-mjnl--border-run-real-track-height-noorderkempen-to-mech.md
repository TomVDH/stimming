---
# stimming-mjnl
title: 'Border Run: real track height Noorderkempen to Mechelen, the Galder dip, graded roads'
status: completed
type: feature
priority: normal
tags:
    - toy:benelux
created_at: 2026-11-30T19:37:55Z
updated_at: 2026-12-14T20:11:20Z
parent: stimming-obhy
---


Tom, 2026-11-30: "I'd like to have the part where the train line switches from the east side to the west side of the E19 right before we hit belgium", "essentially noorderkempen to mechelen I want redone with the fidelity we just did the luchtbal stretch for", and "the E19 and motorways etc are not flat and paved or gently follow the realistic curves -- they undulate wildly based on the terrain underneath".

- [x] Galder: the HSL passes under the A16 in a short tunnel (102.27 to 102.55 km); the A16 then runs on the window side into Belgium. The rail now dips 4 to 6 m into the cutting before and after it (AHN 0.5 m, sampled at 1 m)
- [x] Noorderkempen to Mechelen (123.8 to 171.0 km): the rail follows the real track up viaducts and embankments (up to 10.7 m) and down cuttings (to -6.1 m), DHMV 1 m; 119 squares a model, 262 MB raw
- [x] trackz.py: AHN by WCS 2.0; the ride's own tunnels count as tunnel; route.py follows the track both ways, eased over 500 m past each window
- [x] Roads graded: in the fine band, each road takes its own heights smoothed (about 70 m along, 12 m across) and its verge eases in over 6 m; roads.py now runs before near.py
- [x] Tom rides it live

Tom, 2026-11-30, on the new track heights and graded roads: "Keep them".

## Summary of Changes

The real track height now covers the Galder crossing (100.5 to 104.5 km, AHN) and Noorderkempen to Mechelen (123.8 to 171 km, DHMV), both ways, up and down. Roads in the fine band lie graded. The rest of the line keeps the old rule; the epic stimming-obhy holds the rest.
