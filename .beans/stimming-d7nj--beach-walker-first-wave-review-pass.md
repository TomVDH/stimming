---
# stimming-d7nj
title: 'Beach walker: first-wave review pass'
status: in-progress
type: feature
priority: normal
tags:
    - toy:walker
created_at: 2026-12-14T07:05:17Z
updated_at: 2026-12-14T09:15:14Z
parent: stimming-e74b
---

Source: stimming-e74b, Beach walker, and ____reviews/walker.json. Toy: walker/index.html (three.js 0.170). Budget: under 2.5 MB, 60 fps on a mid laptop.
r187 is separate (stimming-fnjj) and is not part of this pass.

## Fixes (Sonnet)
- [x] Baseline: frame median 36 ms, p95 67 ms at 993x752, pixel ratio 1, Browser pane (shared GPU); 1.17 MB transferred
- [x] Runs longer: lulls no longer read as a stall; 10 minutes, then rest (shared/slowtv)
- [x] Crank knock off, sand crunch kept; three-layer wind (Tom judges by ear)
- [x] Noon: cloud in front of the sun rolls off before it clips; sun unchanged (Tom)

## Fidelity
- [ ] Ocean aliasing (Opus)
- [x] Shared flare, shared/flare.js: same look, Flare rows in Dev (Sonnet)
- [ ] Cirrus variety (Sonnet)
- [ ] Walker model refresh (Sonnet, reference photos first)

## Shared modules
- [ ] Time of day on shared/daytime.js, or say why not (Opus)
- [ ] Cloud module spike: shared/clouddeck (Opus)

## New content
- [ ] 4 coast types, random on load (Sonnet, after an Opus spec)
- [ ] Lantern on the walker's front at dusk and night (Sonnet)
- [ ] Weather: drizzle, fog, wind gusts, clear sunset (shared/weather, precipfield; Opus sets cost, Sonnet builds)
- [ ] Cost of precipitation and clouds, measured

## Ask Tom
- [ ] Extract water and wet sand into shared/ (own bean, Tom's yes)
