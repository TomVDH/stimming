---
# stimming-fmf5
title: 'Shared FX: physical sky for WebGPU (atmosphere-tsl.ts)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-20T07:28:26Z
updated_at: 2026-12-20T08:09:44Z
parent: stimming-nbht
---

Plan: docs/plans/fxlab-scenes.md. Part of stimming-iqo7. Tom picked it, 2026-12-19. Same numbers as atmosphere.js. Tom looks before it lands.

Built on this branch: the parts, and makeSkyBake() for a baked map. The map agrees with skyLight() within 1 percent on average, with the sun at 60, 11 and -3 degrees.
The Sky card does not use it yet.

## 2026-12-20

The flaw: atSecond() in atmosphere.js (and its JS twin) lights low air with sun from 20 km up, not reddened. Sunsets go pink. The Daytime card has it too.
- [x] multiTable(): many-bounce light after Hillaire 2020, in the WebGPU half
- [ ] The same table in shared/atmosphere.js; toys use it, so Tom's yes first
- [ ] The Daytime card opens on a scene that shows the sky (cards.js: the FX front session)
- [ ] multiTable() takes 365 ms on a haze change: make it quicker
- [ ] CPU ambient and exposure from the new sky
- [ ] CREDITS.md: Hillaire 2020
