---
# stimming-z1lv
title: 'Flare stack: spike: a physically based water renderer'
status: completed
type: task
priority: normal
tags:
    - toy:flarestack
created_at: 2026-11-30T05:21:21Z
updated_at: 2026-12-14T20:09:21Z
---


Tom, 2026-11-29: the Buoy Business sea shader went through a lot of iterations and the ocean here is not convincing; spike, at small scale, a whole new physically based water renderer. Lives inside flarestack (Tom). Question: does light in real units, a statistical surface BRDF and a measured water body give a convincing open sea on the live FFT?

- [x] Spike page flarestack/spike-water.html: one sea patch, one sun and sky, no rig
- [x] Sky light in real units from shared/air.js
- [x] Surface: sun glitter and sky mirror from the wave slope statistics
- [x] Water body from absorption and backscatter values
- [x] Foam as a matt layer
- [x] Tom's verdict

## Findings so far (2026-11-29)

- The light holds together: one sun value feeds the sky, the glitter path, the mirror and the water body. A low sun gives a believable sea with no tuned colours.
- Foam, fixed: whitecap cover follows the wind (Monahan); the fold limit comes from the fold measure's spread; only the two long cascades break; the foam memory reads the same measure; old foam erodes to the walls between bubble cells.
- Foam, open: the 0.8 factor on the fold limit is tuned by eye, not derived; the cover is very sensitive to it (0.6 gave about 70 % cover, 1.0 gave almost none).
- Near field, fixed: slope maps come straight from the transform (with mipmaps), and a fourth 8.8 m ripple cascade carries waves down to 0.15 m. The blocky facets are gone and the glitter breaks into sparkles.
- The sky is single scatter only, so it is too dark away from the sun.
- Build note: an extra entry must sit in src/ itself; tools/build.mjs rewrites shared paths for dist/, not dist/<folder>/.
- Foam look, Tom 2026-11-29: Buoy Business's breakup made white water "far more faded and smoothy and smeared". The spike now uses its streak-and-vein breakup with soft ramps; the hard bubble-cell lace is out. A high foam gain turns it into hard white blobs: keep the gain low.

## Summary of Changes

Tom's verdict (2026-11-29): 'we dont need advacned physics here other than the LOOK of the waves'. The physically based route stops here.
The spike page stays as a reference: live FFT cascades, slope maps, a foam memory map and the Bruneton light chain.
The toy's sea goes look-first: the reference is a heavy, dark sea, matched by eye in `flarestack/src/sea/sea.ts`.
