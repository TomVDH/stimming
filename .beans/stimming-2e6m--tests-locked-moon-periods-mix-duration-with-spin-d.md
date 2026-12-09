---
# stimming-2e6m
title: 'Tests: locked-moon periods mix duration with spin direction'
status: todo
type: bug
created_at: 2026-12-09T00:49:04Z
updated_at: 2026-12-09T00:49:04Z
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

- [ ] Confirm the signed-day convention in `planetarium/src/world/bodies.ts`
- [ ] Compare duration and direction separately in the test, without weakening either
- [ ] `node --test tests/planetarium-moons.test.mjs` passes
