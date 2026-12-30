---
# stimming-gpxk
title: 'Volcano: wind lowers the ash and carries it off'
status: in-progress
type: task
priority: normal
tags:
    - toy:volcano
created_at: 2026-12-25T10:27:37Z
updated_at: 2026-12-25T10:37:21Z
parent: stimming-xexs
---

Tom, 2026-12-25: 'Stronger wind effect'. In the papers a small eruption stands 56 % lower in wind (Costa 2016). Ours stood 7 % lower in a full storm.

- [x] The column comes down and streams downwind as Weather rises; calm stays as it is
- [x] The lightning stays inside the bent ash
- [x] Seen at calm, opening and storm; tests pass; docs true
- [ ] Tom's look

## State, 2026-12-25

`grip()` in `volcano/plume.js` turns the wind (0 to 1) into: a slower, shorter, wider, cooler and thicker jet that leans downwind, and gas that cools sooner and falls out later. The gas's wind is raised 1.8 times, because the shared grid halves it near the vent and the summit stands in the full wind.

Top of the ash 90 s after a full hold, read from the gas, two runs where given (the gas is chaotic, so single runs differ by up to 0.4 km):

| Weather | 0.04 | 0.15 (opening) | 0.35 | 0.55 to 0.6 | 1 |
|---|---|---|---|---|---|
| Top | 1.9 km | 1.4 to 1.7 km | 1.0 to 1.4 km | 1.2 to 1.8 km | 0.9 km |

Seen in stills only: the pane was hidden, so no live run and no frame rate.
