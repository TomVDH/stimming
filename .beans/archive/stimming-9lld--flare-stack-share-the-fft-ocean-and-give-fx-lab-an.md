---
# stimming-9lld
title: 'Flare stack: share the FFT ocean and give FX lab an ocean card'
status: completed
type: feature
priority: normal
tags:
    - toy:flarestack
created_at: 2026-12-09T22:39:11Z
updated_at: 2026-12-14T20:11:07Z
---


Extract the reusable GPU FFT ocean engine from Flare stack and give FX lab an Ocean card. Keep Flare stack's sea recipe, hero rollers, rogue wave and rig-leg foam local. Tom asked to start with water (2026-12-09).

- [x] `shared/ocean.ts`: JONSWAP systems, density, deterministic draws, `oceanFill`, and `createOcean(THREE, renderer, { cascades, derivs })` with `fill`, `run`, `out`, `deriv`, `foam`, `dispose`.
- [x] Flare stack's `src/sea/fft.ts` and `spectrum.ts` delegate to the shared engine; sea and spike-water share the engine.
- [x] Initial FX Lab Ocean card was added; its FFT engine is real and type-checked.
- [ ] Replace the card's simplified surface shader and recipe with Flare Stack's exact sea surface bundle. Follow-up bean: `stimming-r3wj`. Do not sign off the initial card.
- [ ] Visual frame check in Tom's pane and code review.

The first FFT engine extraction merged in PR #141. The card's hand-built plane shader does not use Flare Stack's full definition; the follow-up extracts the existing bundle once and makes both Flare Stack and FX Lab call it.
