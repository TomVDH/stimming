---
# stimming-87p2
title: 'Transit hub: gentle PBR materials on the block'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-24T11:31:32Z
updated_at: 2026-12-24T11:48:19Z
parent: stimming-vr8w
---

Tom, 2026-12-24: "lets start to pbr gently every single object in the scene".

- [x] Concrete, pavers, painted steel and rails from shared/surfaces-gl.ts
- [x] Asphalt, road paint, soil, grass, leaves, bark and glass on the same tiles
- [x] A sky for metal and glass to mirror, dimmed where little light comes
- [x] Dev rows, fps, docs
- [x] Tom's look (Tom, 2026-12-24: "Materials are good")

Surfaces on and off, four times in turn on a busy Mac: 33 fps on, 23 fps off on average. The load hides any cost. The 60 fps check on a quiet Mac is open.

## Summary of Changes

All parts of the block take their surface from shared/surfaces-gl.ts in transit/src/scene/skin.ts, with rows in the Dev group Surfaces. Commit 18feb0142.
