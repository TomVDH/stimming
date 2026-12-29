---
# stimming-c5rv
title: 'Beer pour: the bottle in full PBR'
status: todo
type: feature
priority: high
tags:
    - toy:beer
created_at: 2026-11-30T08:32:16Z
updated_at: 2026-12-14T20:09:48Z
---


Tom, 2026-11-30: 'bottle needs to be PBRd hard core'. The bottle is one MeshBasicNodeMaterial with hand shading (beer/src/scene/bottle.ts): brown glass from the lamp, the beer as a tint, the labels lit by the key only, the cap as a flat colour.

- [ ] Brown glass on three's physical transmission (as the glass and the stream), with real thickness and absorption
- [ ] The beer inside as its own volume, seen through the glass (level, meniscus, foam band)
- [ ] Labels as paper: roughness, a little sheen, the glass over them
- [ ] The painted cap on the resting bottle as the crown cap mesh
- [ ] Blurred bottle and sharp lifted bottle stay one look
- [ ] Windows compile time checked (?compile)
