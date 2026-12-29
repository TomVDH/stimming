---
# stimming-3ueq
title: 'Salmon run: strip to a static weir view'
status: completed
type: task
priority: normal
tags:
    - toy:salmonrun
created_at: 2026-11-29T23:08:13Z
updated_at: 2026-12-14T20:12:33Z
parent: stimming-re1y
---


Tom, 2026-11-29: "Rather than a interactive thing -- we're instead transforming to a static POV on a weir and we'll up the fidelity -- strip out everything other than the graphics to this thing".

Answers: keep the salmon; camera side-on along the log; fall flow 2.4 m3/s; delete the game code (git keeps it).

- [x] Delete keeper, play, bear, director, decor, touch input and their tests
- [x] Salmon: a steady run below the weir that holds, pushes and leaps it
- [x] Fixed camera side-on to the lower step log; flow fixed at 2.4; fall light
- [x] Bar: no actions, no pieces; Dev keeps model views, flow and camera rows
- [x] Docs: toy doc, plans marked superseded, toys.json text
- [x] Check live, commit, push

toys.json needed no change: the entry has no text that names the game.

## Summary of Changes

The toy is one still view of the lower step log's weir: side-on from the near bank, fall flow 2.4 m3/s, a fall-morning light. The game (year, keeper, pieces, tally, cards, director, free look), the bear, the trees, ferns and nurse logs, touch input and the seven keeper test files are deleted. The salmon stay as a steady run of 36 below the weir that holds, pushes and leaps it. The bar shows only mute and Dev; Dev keeps the model views, the discharge and the camera rows.
