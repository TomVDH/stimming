---
# stimming-9lld
title: 'Flare stack: share the FFT ocean and give FX lab an ocean card'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-09T22:39:11Z
updated_at: 2026-12-09T22:56:50Z
---

Extract the reusable GPU FFT ocean engine from Flare stack and give FX lab its own Ocean card. Keep Flare stack's sea recipe, hero rollers, rogue wave and rig-leg foam local. Tom asked to start with water (2026-12-09).

- [x] `shared/ocean.ts`: JONSWAP systems, density, deterministic draws, `oceanFill`, and `createOcean(THREE, renderer, { cascades, derivs })` with `fill`, `run`, `out`, `deriv`, `foam`, `dispose`.
- [x] Flare stack's `src/sea/fft.ts` and `spectrum.ts` now delegate to the shared engine; its sea and spike-water views keep their own recipes and look.
- [x] FX lab Ocean card (`fxlab/oceanbench.js`): own three.js canvas, Weather, Foam and Speed, a pinned Run row.
- [x] `tests/ocean.test.mjs`: normalisation, rougher seas carry more slope, deterministic banded amplitudes.
- [x] Build, 98-project type check, 862 tests.
- [ ] Frame check in Tom's pane (the only dev server serves the main checkout) and code review before merge.
