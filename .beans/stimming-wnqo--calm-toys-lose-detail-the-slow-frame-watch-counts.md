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
- [ ] stirbar

## Not on the main shelf

- [ ] bz
- [ ] cloudbottle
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

NEXT: Tom's yes on Opal turn, then Stir vortex.
