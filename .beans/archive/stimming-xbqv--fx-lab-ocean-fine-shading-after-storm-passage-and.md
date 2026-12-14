---
# stimming-xbqv
title: 'FX lab Ocean: fine shading after Storm Passage, and spindrift only on breaking crests'
status: completed
type: task
priority: normal
created_at: 2026-12-13T20:06:49Z
updated_at: 2026-12-13T20:08:48Z
---


Tom, 2026-12-13: 'the new sea is much beter -- but the spindrift foam splashes happen on crests -- currently it winds all over largely.'

- [x] ocean-surface.ts option fine: fine normals and ripples, trough shadow, teal scatter, foam lace and bubble light (after Storm Passage, MIT)
- [x] seascape option fine; storm keeps more FFT chop; Ocean card: ACES, sky dome, deeper water
- [x] Crest probe: the FFT's new foam (foam map G) read back at 64 x 64; spindrift only where a crest breaks; less wind carry
- [x] Docs, credits; check in Edge; commit

## Summary of Changes

- `ocean-surface.ts` option `fine`, after Storm Passage (MIT): fine normals and a wind ripple near the eye, a 3-tap trough shadow toward the key light, teal scatter through the wave faces, foam lace with dark holes, and bubble-lit foam. Flare Stack does not turn it on.
- `ocean-recipe.ts` `stormFft`: the Ocean card keeps 90 % of the FFT chop in a storm.
- `ocean.ts`: the foam map's G channel holds this frame's new foam.
- `seascape.ts`: option `fine`; a 64 x 64 crest probe reads the new foam back at most eight times a second; Spindrift spray starts only where a crest breaks.
- `seasplash.ts`: higher crest thresholds, shorter gale plumes, less wind carry.
- `fxlab/oceanbench.js`: ACES, a sky dome of the reflected sky, deeper water. Docs and credits.
