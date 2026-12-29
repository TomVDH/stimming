---
# stimming-1xni
title: 'Glass: bar to the control bar standard'
status: completed
type: task
priority: normal
tags:
    - toy:glass
created_at: 2026-11-03T20:43:02Z
updated_at: 2026-12-14T20:07:32Z
parent: stimming-x6ef
---


Bring the Glass bar onto the Control bar standard (AGENTS.md, a8a95fd).

- [x] Hammer | Gun | Brick stays as the one choice group
- [x] Rewind stays as the one action
- [x] Glass types move into Settings (sliders icon, before the (i))
- [x] Annealed reads Window, a plain word
- [x] QA at 1280 and 375 px, clean console
- [x] Commit through a private index and push

## Summary of Changes

- The bar is Hammer | Gun | Brick, Rewind, then Settings and the (i) at the right edge.
- Settings holds one group, Glass, with all nine glasses. It opens on hover or tap. A tap on a glass, a tap elsewhere or Escape closes it. Arrow keys step glasses and keep it open.
- Annealed reads Window. The stored key stays annealed, so saved picks still load.
- At 375 px the bar takes two rows: the tools, then Rewind, Settings and the (i). The controls do not fit one row with their text.
