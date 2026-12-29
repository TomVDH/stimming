---
# stimming-yynw
title: 'Planetarium: depth of field on a moon, its world behind goes soft'
status: in-progress
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T06:38:07Z
updated_at: 2026-12-14T20:06:30Z
parent: stimming-f492
---


Tom (relayed, 2026-12-06): 'can we get slight dof // bokeh when hovering aroudn a moon and the main planet is in sight'.

On a moon's view, the moon stays sharp and its world behind goes slightly soft, with round bokeh on bright points. Off when no world is in frame. A Dev row for its strength in the Post group.

- [x] Claim post.ts from the probe camera session
- [x] Depth of field pass (dof.ts): blur per pixel from depth, a 48-tap gather
- [x] Post wiring: on only on a moon with its world in frame; the identity rule holds
- [x] Dev row: Post > Depth of field
- [x] Check on both backends
- [ ] Tom judges it live
