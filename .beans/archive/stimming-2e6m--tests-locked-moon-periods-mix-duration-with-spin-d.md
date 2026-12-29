---
# stimming-2e6m
title: 'Tests: locked-moon periods mix duration with spin direction'
status: completed
type: bug
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-09T00:49:04Z
updated_at: 2026-12-14T20:13:35Z
parent: stimming-kdl6
---


Found by the first full `npm test` run (`stimming-04og`), 2026-12-09.

`tests/planetarium-moons.test.mjs:23` compares `WORLDS[id].dayH / 24` directly with `satOf(id).days`. The day is signed for spin direction; the orbital period is positive.

Current failures:

| Moon | Signed day, days | Orbit, days |
|---|---:|---:|
| Triton | -5.876854 | 5.876854 |
| Charon | -6.387221 | 6.387221 |

A locked moon's day duration equals its orbital period. Direction is a separate fact.

- [x] Confirm the signed-day convention in `planetarium/src/world/bodies.ts`
- [x] Compare duration and direction separately in the test, without weakening either
- [x] `node --test tests/planetarium-moons.test.mjs` passes

## Summary of Changes

Confirmed the convention in `bodies.ts` (`dayH`: "Sidereal day in hours; a negative day turns backward") and `satellites.ts` (`days` positive; direction is `inc > 90` — Charon 180°, Triton 156.9°). The test now checks the day duration against the period via `Math.abs(dayH) / 24` and, separately, asserts spin sign matches orbit direction for every locked moon. `node --test tests/planetarium-moons.test.mjs`: 9 of 9 pass.
