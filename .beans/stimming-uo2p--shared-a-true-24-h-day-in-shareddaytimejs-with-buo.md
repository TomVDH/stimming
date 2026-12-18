---
# stimming-uo2p
title: 'Shared: a true 24 h day in shared/daytime.js, with Buoy Business''s night'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T04:50:18Z
updated_at: 2026-12-18T07:41:58Z
parent: stimming-vqjw
---


Tom, 2026-12-06: "there is no true 24hr tod like we had in buoy business -- is the tod here our shared tod module? needs to be seriously revised -- check buoy business if there exists things to bring into our shared shaders". Then: "Yes, open the bean".

## Why

- Two shared time-of-day systems exist. `shared/daytime.js` is a staged clock on the `sky.js` palette (Flare Stack, Foghorn, Scramble, Jet hover, Rose window, Salmon run, Sorter, Wires). `shared/atmosphere.js` with `shared/sunmoon.js` is physics at a real date and place (Tarp wrap, Albedo).
- Albedo runs the physics at Brussels on 21 June. The night never goes dark (sun at -15.6 degrees at most), the moon sets at 01:26, and the sky draws no moon, no moon disc, no stars and no city glow.
- Buoy Business (`havoc/lab/ocean/ocean.js`, Tom's own) has a staged 24 h day that reads well at every hour.

## Buoy Business parts to lift

1. The sun on a fixed arc: up at 6, down at 18 (`sunTrue`).
2. The moon opposite the sun, never under 0.3 of height (about 17 degrees): every night has a moon and a silver path on the water.
3. The night sky (`nightSky`): a navy gradient, the moon's disc and a soft halo.
4. The key light ramp: warm white, orange low, cool moonlight `#5d6b8c`. The horizon and the zenith ramp the same way.
5. Night lifts: exposure x1.4, the water body floor x0.22, the glass glow x5.

## Goal

`shared/daytime.js` becomes the one 24 h driver, with Buoy Business's night. A physics toy can take the sun's place from `sunmoon.js`. Albedo is the first adopter and the testbed.

## Checklist

- [x] Plan: a revision section in `docs/plans/daytime.md`
- [x] Tom's yes on the plan before any edit in `shared/` (Tom, 2026-12-06: "Approve the plan")
- [x] Night sky GLSL from `nightSky`: navy gradient, moon disc, halo (in `sky.js` or `atmosphere.js`)
- [x] Staged moon in `daytime.js`: opposite the sun, kept high; an option
- [ ] Key light ramp to cool moonlight: compare Buoy Business's with the `light` in `daytime.js` (Tornado, Railgun); keep one
- [x] Night lifts (exposure, water floor, glass glow) as `dayAt()` values; `night` and `key` too
- [x] Physics option (`atmosphereFor()`): a physical sky lit from the clock's sun and moon
- [ ] The water at night: the moon path and the body floor, as notes or values for `shared/water.js`
- [ ] Settle stimming-57v0 (the golden preset sets the sun under the horizon)
- [x] Current `daytime.js` users keep their frame: 0 of 7,712 values differ; 23 of 23 tests pass
- [ ] Albedo adopts it: one visual change at a time, judged live by Tom
  - [x] A1: the clock drives the sky through atmosphereFor(); opens at 14:39 (awaits Tom's verdict)
  - [x] A2: skNight() and the stars replace the navy floor and the night lift (awaits Tom's verdict)
  - [ ] A3: the high moon is the key at night
  - [ ] A4: the night lifts
- [ ] Docs: the plan, the `shared/AGENTS.md` row, `docs/toys/albedo.md`
