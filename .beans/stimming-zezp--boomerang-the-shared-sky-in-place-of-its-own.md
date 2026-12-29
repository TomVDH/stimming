---
# stimming-zezp
title: 'Boomerang: the shared sky in place of its own'
status: completed
type: task
priority: normal
tags:
    - toy:boomerang
created_at: 2026-12-24T09:19:28Z
updated_at: 2026-12-24T09:33:04Z
parent: stimming-0u78
---

Tom, 2026-12-24: 'Plan the shared sky', then 'Start step 1' at the golden hour. The toy's own sky is a copy of a shared effect (docs/standards/shared-fx.md). Classic model: shared/sky.js with shared/daytime.js. One visible change each; Tom looks after each.

- [x] 1 Sky: boomerang/src/scene/sky.ts calls SKY (skSky, skClouds) with skyAt(golden); the toy keeps its sun direction
- [x] Tom looks at step 1: hour 17, not 18.3; 'Good, do step 2' (2026-12-24)
- [x] 2 Light: sun, fill and haze colour from dayAt() in world.ts
- [x] Tom looks at step 2: 'Keep it, do step 3' (2026-12-24)
- [x] 3 Dev rows: the Sky group; values in shared/fx-presets.js (needs Tom's yes, rule 3)
- [x] Tom looks at step 3: 'Good, close it' (2026-12-24)

## Summary of Changes

Boomerang draws its sky and cloud with shared/sky.js and takes the sun colour, the fill and the haze colour from shared/daytime.js, at hour 17. The Dev sheet has Daytime's hour and Sky's cloud cover; the values are in FX_PRESETS.boomerang. The toy keeps its sun direction, its sun disc and its two light levels. The haze is still three.js fog.
