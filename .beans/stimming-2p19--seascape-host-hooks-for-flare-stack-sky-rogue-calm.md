---
# stimming-2p19
title: 'Seascape: host hooks for Flare stack (sky, rogue, calm, shared time uniforms)'
status: completed
type: task
priority: normal
created_at: 2026-12-14T00:40:15Z
updated_at: 2026-12-14T00:55:16Z
---

Tom, 2026-12-13: flare stack receives the full new ocean; he said yes to the shared extensions this move needs.

createSeascape gains:
- [x] option sky: the host's sky uniforms and SKYFN (Flare stack's sky carries flame, bolt and haze light)
- [x] option rogue: the host owns uRogue; a rogue(x, z, sv) height callback feeds leg sway, the fluid's climb and the splash height
- [x] set() takes calm, swellRatio and chopRatio (the fog's stillness), passed to seaState
- [x] common: the shared uTime, uRed, uRogue uniforms, for host parts (impact spray)
- [x] FX lab Ocean card unchanged (defaults keep today's frame)
- [x] shared/AGENTS.md row for seascape.ts updated

## Summary of Changes

createSeascape takes sky and rogue options; set() takes calm, swellRatio and chopRatio; the API returns common. Defaults keep the Ocean card as it was (checked in the Browser pane).
