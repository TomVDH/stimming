---
# stimming-v9hp
title: 'Window seat: modelled wing flap, aileron and fairings'
status: completed
type: task
priority: normal
tags:
    - toy:window
created_at: 2026-11-04T23:30:00Z
updated_at: 2026-12-14T20:11:15Z
parent: stimming-w1nd
---



Round 5, phase 4b. Tom picked "modelled, cruise": the flaps stay stowed.
Today the wing is one flat quad with a painted flap seam.

- [x] Split the wing quad: main box, inboard flap, outboard aileron, spoiler panels
- [x] Real seams and gap shadows between the panels
- [x] Three flap-track fairings ("canoes") poke out past the trailing edge
- [x] The aileron and spoilers twitch a degree or so in turbulence
- [x] Screenshots to Tom: Dusk and Dawn, wing in full view

## Notes

- Tom (2026-11-08): wing, winglet and nacelle fidelity. Added: airfoil curvature in the shading, a moon or sun glint, slat, spoiler, flap and aileron seams, walkway lines, three flap-track fairings (ellipsoids), and an engine nacelle (capsule) with a dark inlet and a polished lip. Panels do not move yet.

Fairings: tapered canoes (round cone, squashed across the span) replace the ellipsoids. Paint gains sky fill and sun or moon diffuse.

Wing: five flexed panels out to 22 m with smooth normals; winglet kept. Seam tests were inverted and shaded whole spoiler and slat panels dark; fixed. Reflection stays above the horizon.

Wing after the 787 planform: LE swept 28 deg, root chord 10.7 m to tip 1.6 m, straight inboard TE to a kink at the engine; span 25 m plus winglet. Rest eye moved to x -0.04 so the tip stays in view. Panel lines follow straight planform edges at 3 cm width. Gloss: Schlick Fresnel and a three-lobe glint.

Paint: matte satin when dry (roughness 0.66, clear coat 0.1). Rain wets it to a gloss over a few seconds; it dries over about 30 s. Winglet: Boeing blended type. A 0.6 m bend turns it up to 85 degrees, then a straight blade. Leading edge swept 38 degrees, chord 1.25 m to 0.55 m, root 35 cm aft on the tip.

Turbulence (Tom: make the flex real): one smooth gust field replaces the random kicks. Vertical and sideways gusts are each a slow swell (2 s) plus a fast chop (0.35 s), about 3.5 m/s at full. The plane's climb rate follows the gust about 1.1 s late; that lag jolts the eye. The gust's lift drives the wing's two modes (1.1 Hz, 3.2 Hz): an updraft lifts the tip about 12 cm per m/s, in step with the cabin's lurch.


## Summary of Changes

Bean triage, 2026-11-22 (Tom: "Yes, close them").
- `window/wing3.js` models the main box, flap, flaperon, aileron, spoilers and flap-track fairings.
- The hinged parts answer the bank and twitch in turbulence.
- The screenshots fell under later wing rounds and the sign-off.
