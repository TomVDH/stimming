---
# stimming-wnqo
title: 'Calm toys lose detail: the slow-frame watch counts the 30 fps drift'
status: in-progress
type: bug
created_at: 2026-12-24T07:47:20Z
updated_at: 2026-12-24T07:47:20Z
---

A calm toy drifts at 30 fps on purpose, but its loop calls `D.frame(dt)` on every frame. `shared/detail.js` counts frames under 38 fps as slow. After about six seconds the toy steps its detail down on a fast machine.

Found in Rose window (stimming-6jwl, commit 7fccbe913). The fix there: an `atFull` flag, set from `lively` before `schedule()`, and `if (atFull) D.frame(dt);`.

One toy at a time (AGENTS.md rule 5). Confirm each toy in the browser pane before its fix. `shared/detail.js` stays as it is (rule 3).

## Main shelf

- [x] leafshadows (first; Tom looks before the rest)
- [x] opal
- [x] stirbar

## Not on the main shelf

- [x] bz
- [x] cloudbottle
- [ ] desirepaths
- [ ] doubleslit
- [ ] eclipse
- [ ] epicycles
- [ ] eventhorizon
- [ ] hurricane
- [ ] lavacoast
- [ ] steelline
- [ ] tide
- [ ] wheat

## Checks per toy

- [ ] Rung 0 after a calm period on a fast machine
- [ ] Real slow frames still step the detail down
- [ ] `npm test` and `npm run check`

## Leaf shadows, 2026-12-24

Checked in the in-app pane on a 60 Hz timer clock, because a hidden pane stops the real frame clock.

| Case | Before | After |
|---|---|---|
| Calm, 18 s at 60 Hz | rung 3, 2016x1504 to 1794x1338 | rung 0, 2016x1504 |
| Gusts, 10 s at 60 Hz, then calm 8 s | not run | rung 0 |
| Gusts, 45 ms frames | not run | rung 1, 2, 3 as before |

Draw time with a forced read: 4.8 ms at rung 0, 4.0 ms at rung 3 (rough, shared GPU).
A slow machine keeps full detail while the toy is calm. The watch counts lively frames only.

## Opal turn, 2026-12-24

Tom said yes to Opal turn after Leaf shadows. Same 60 Hz timer clock.

| Case | Before | After |
|---|---|---|
| Calm at 60 Hz | rung 1, 2016x1504 to 1867x1393 (14 s) | rung 0, 2016x1504 (18 s) |
| Turns at 60 Hz, then calm | not run | rung 0 |
| Turns, 45 ms frames | not run | rung 1, 2 |

Draw time with a forced read: 3.6 ms at rung 0, 4.9 ms at rung 2 (rough, shared GPU; no clear difference).

## Stir vortex, 2026-12-24

Tom said yes to Stir vortex after Opal turn. Same 60 Hz timer clock.

| Case | Before | After |
|---|---|---|
| Calm at 60 Hz | 2016x1504 to 1717x1281 (17 s), then 1288x961 (21 s) | 2016x1504 (25 s) |
| Drops at 60 Hz, then calm | not run | 2016x1504 |
| Drops, 45 ms frames | not run | 1717x1281, then 1288x961 |

Frame time with a forced read, on a busy shared GPU: 17.5 ms and 70 ms in two runs at full detail, 23 to 33 ms at the lowest. The readings are too noisy to compare. The toy doc says 7.6 ms on a quiet machine.
Open: on a slow or busy GPU the calm toy keeps full detail and can run slowly, because the watch counts lively frames only.
Tried and dropped: feed the watch the drift frame time minus 17 ms. A drift frame that misses one 60 Hz tick lasts 50 ms, and a calm toy stepped down again after 18 s.

## BZ reaction, 2026-12-24

Tom said yes to BZ reaction after Stir vortex. Same 60 Hz timer clock.

| Case | Before | After |
|---|---|---|
| Calm at 60 Hz | rung 1 at 14 s, rung 2 at 18 s; 2016x1504 to 1867x1393 | rung 0, 2016x1504 (24 s) |
| Taps at 60 Hz, then calm | not run | rung 0 |
| Taps, 45 ms frames | not run | rung 1, 2 |

Calm frame time with a forced read at full detail: median 4.7 ms, p90 9.9 ms (rough, shared GPU).

## Cloud in a bottle, 2026-12-24

Tom said yes to Cloud in a bottle after BZ reaction. Same 60 Hz timer clock.

| Case | Before | After |
|---|---|---|
| Calm at 60 Hz | 1717x1281 to 1008x752 on Standard; 2016x1504 to 1717x1281 on High | rung 0, 2016x1504 (22 s) |
| Squeezes at 60 Hz, then calm | not run | rung 0 |
| Squeezes, 45 ms frames | not run | rung 1, 2 |

The site quality changed from Standard to High in another tab during the first run, so it shows both.
Calm frame time with a forced read: median 10 to 11 ms at full detail, 13.5 ms at rung 2 (rough, shared GPU; no clear difference).

NEXT: Tom's yes on Cloud in a bottle, then Desire paths.
