---
# stimming-pqkv
title: 'Shared: a caustics module with an FX lab card, from Caustic pool'
status: completed
type: task
priority: normal
tags:
    - toy:pool
created_at: 2026-12-24T05:19:53Z
updated_at: 2026-12-24T05:46:04Z
parent: stimming-nrme
---

Tom: "caustics themselvs need to be come shared FX module". His order (2026-12-13): the shared caustics card first, with Pool as the reference.
A change in `shared/` needs Tom's yes before the edit.

The source is the pool's own effect: a mesh of light rays through the water, brighter where the mesh shrinks, with split colours (`CAUS_VS`, `CAUS_FS` in `pool/src/main.ts`).

- [x] Spike: what goes in and out, so raw WebGL2 toys (pool, ice, snow) and three.js toys (beer, aquarium) can both use it
- [x] The module, for raw WebGL2 first
- [x] The FX lab card and its Dev rows
- [x] Rows in `shared/AGENTS.md` and `docs/standards/shared-fx.md`
- [x] Tom's look at the card (2026-12-23: "Looks right, move it")

## What goes in and out

In: the water as GLSL (`csSurface`: height and slope), the light that gets through (`csTint`), the area, the depth and the light direction. Out: one light map, and GLSL that reads it at any point.
The shape of the pool, the floaters and the foam stay in the toy.
Raw WebGL2 toys can use it now. Three.js toys need a version of their own: see the bean "Shared: caustics for three.js toys". Ice and Snow have no water surface, so it does not fit them.

## Check against the pool (2026-12-23)

Both passes drew one live frame of the pool, with its own water, floaters and foam. The mean light is 0.9437 in both. The mean difference is 0.001; 1% of the values differ by more than 0.02, at the edges of the bright folds.

`tests/fx-standard.test.mjs` lists the card under `OWED.toys` until a toy loads the module (stimming-vabu).

## Summary of Changes

`shared/caustics.ts` and its front `caustics-fx.ts` hold the effect for raw WebGL2. The FX lab has a Caustics card with a figure, Compare and a light map view. Tests cover the ray maths.
