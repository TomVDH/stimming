---
# stimming-iq8n
title: 'Flare lens kit and Ocean card: grouped, deeper controls; Buoy Business and Look rule as models of one engine'
status: completed
type: feature
created_at: 2026-12-10T00:24:12Z
updated_at: 2026-12-10T00:24:12Z
---

Tom, 2026-12-10: group and expand the Lens and Ocean controls for real rendering and style control; the Buoy Business values and the Look rule are not integrated; ghosts are always coloured.

- [x] flLens carries both models (Look rule, Buoy Business) with each one's own constants; neutral defaults (dispersion 0)
- [x] Lens: Model, Source colour, Light (body, thickness), Aperture, Ghosts (size, back, spread), Streak (length, thickness), Spikes (length, sharpness, rotation), Lens, Finish
- [x] Lens kit on Look rule equals the Look rule call, on Buoy Business equals the Buoy call (pixel diff)
- [x] Ocean: Sea (Weather, Waves, Chop, Foam, Speed), Sky and light (Hour, Cloud cover, Haze), Water colour, View (Yaw, Pitch, Distance, Field of view, Height), Spindrift (strength, wind), foam fluid
- [x] Every visible control changes the picture
- [x] Build, types, tests, docs

## Summary of Changes

Flare: one engine, Look rule and Buoy Business as two models of `flLens` (parity within 1/255), grouped rows, new controls (ghost size, spread, back ghost, spike reach, sharpness, rotation, streak thickness and length, orb fall, warmth, body), ghosts uncoloured by default (dispersion 0). Ocean: Sea, Sky and light, View, Foam model, Foam layers and Foam fluid groups; Wave height, Chop, Hour, Clear sky, Water depth, Field of view, Look at height. Found and fixed: the lab gave the FFT the surface's chop, not the recipe's.
