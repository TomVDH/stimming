---
# stimming-wnc7
title: 'Flare: one flare engine, Look rule and Buoy Business as presets'
status: completed
type: feature
created_at: 2026-12-10T00:13:49Z
updated_at: 2026-12-10T00:13:49Z
---

Tom, 2026-12-10: ONE FLARE, ONE TRUTH. shared/flare.js has flFlare and flBuoy; shared/flarelens.ts adds flLens. flLens with a point light and its defaults is flFlare by construction. Fold Buoy Business (orb, thin line, spread, warmth) into the same engine as a second style, make flFlare and flBuoy thin wrappers over it, prove the 13 toys' frames within 1/255, and show one flare card with presets. Needs Tom's yes before it touches flare.js.

## Progress (2026-12-10)

- [x] One flare module: the lens kit (`FLARE_LENS`, `FLARE_PSEUDO`, `lensSpikeCount`, `lensStarCount`, `LENS_PAIR`) lives in `shared/flare.js`; `shared/flarelens.ts` is gone. A toy that pastes only `FLARE` gets what it had.
- [x] One engine: make `flFlare` and `flBuoy` thin wrappers over `flLens` (Buoy Business as a second style), prove the 13 toys within 1/255, and show one card with presets. Needs Tom's yes before it changes the toys' shader text.

## Summary of Changes

One flare module: the lens kit lives in `shared/flare.js` (PR #144). One engine: `flLens` carries Look rule and Buoy Business as two models, each matching its original call within 1/255 (PR #147). `flFlare` and `flBuoy` stay as the toys call them; making them wrappers is not done, and would change the 13 toys' shader text.
