---
# stimming-fj4s
title: 'Volcano: the ash climbs at a real pace'
status: completed
type: task
priority: normal
tags:
    - toy:volcano
created_at: 2026-12-25T10:07:02Z
updated_at: 2026-12-25T10:20:27Z
parent: stimming-xexs
---

Tom, 2026-12-25, on the ash measured against the papers (`stimming-xexs`): 'Yes, slow it'.

- [x] The ash runs at a third of its old pace; the wind keeps its true speed
- [x] The lightning stays inside the slower ash
- [x] Seen in the pane, tests pass, docs true
- [x] Tom's look: 'Yes, keep it' (2026-12-25)

## State, 2026-12-25

`ASH_FX.pace` (0.33) slows the gas and its lobes. The wind on the gas is divided by it, so it keeps its true speed; the umbrella stays on real time.
The slow clock alone showed the vent's forced jet as a bare, smooth pillar for some 25 s. So `ashJet()` shortens the throat of a big blast and sends the ash in heaves; the head rolls from the start.

| Full hold, height over the vent | 5 s | 10 s | 30 s | 45 s | 90 s |
|---|---|---|---|---|---|
| Before | 1.3 km | 1.9 km | 2.1 km | 2.1 km | 2.1 km |
| Now | 675 m | 885 m | 1.5 km | 1.8 km | 1.9 km |

In full storm wind the column leans about 400 m at 1.5 km up; before it did not bend. A half hold now tops out near 1.2 km at 45 s (before: 1.9 km at 30 s), a tap near 0.9 km (before: 1.2 km).
A full blast was watched for 72 s of real time; the half hold, the tap and the storm in stills only.

## Summary of Changes

The ash gas runs on its own slow clock (`ASH_FX.pace`, 0.33, in the Dev sheet), with the wind at its true speed. The vent feeds it in heaves from a shorter throat (`ashJet()`). The bolts stay below the ash's top (`tests/volcano-ash.test.mjs`).
