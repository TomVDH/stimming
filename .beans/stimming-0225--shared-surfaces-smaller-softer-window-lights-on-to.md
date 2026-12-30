---
# stimming-0225
title: 'Shared Surfaces: smaller, softer window lights on tower walls'
status: completed
type: task
priority: normal
tags:
    - shaderbench
    - toy:eastvan
created_at: 2026-12-27T21:26:17Z
updated_at: 2026-12-27T21:27:59Z
parent: stimming-fyt4
---

Tom, 2026-12-27: "need to reduce the size of hte window pips on the buildings a bit for realism -- maybe blur them a little?"

- [x] `towerWall` in `shared/surfaces-outdoor.ts` draws each window light smaller than its pane, with a soft edge
- [x] Two knobs in the front: Light size and Light blur
- [x] The Shader bench card Surfaces and the Dev rows of East Van show them

## Summary of Changes

Each pane now holds a light of its own, smaller than the glass and soft at the edge; the rest of the glass glows faintly. Far points shrink by the same knobs. Windows turn into points a little nearer. `glint` starts at 0.65 and `haze` at 60 %.
