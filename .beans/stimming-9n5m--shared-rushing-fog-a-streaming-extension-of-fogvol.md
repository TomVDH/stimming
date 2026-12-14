---
# stimming-9n5m
title: 'Shared: Rushing fog, a streaming extension of fogvolume.js with its FX lab card'
status: todo
type: feature
created_at: 2026-12-14T09:31:13Z
updated_at: 2026-12-14T09:31:13Z
---

Tom's yes, 2026-12-14 (Whiteout chat). Extend shared/fogvolume.js; no new module.

What: near-field fog that streams past the camera. Noise stretched along a flow direction, advected by a travel offset, marched in short jittered steps near the eye. Optional layers: ground drift (low, fast streaks), gust fronts (a delay by distance downwind), curtains (thin sheets along the flow), banks (large slow blobs). The host defines the light only.

Copies it retires: whiteout/shaders.js (DENS: dens, gustAt, the haze march); window/src/shader.ts (wispDens, nearFog; wing3.ts repeats the field). See stimming-y6mo.

## Checklist
- [ ] Read docs/standards/shared-fx.md, shared/AGENTS.md (Files), fogvolume.js and its users
- [ ] Streaming density in fogvolume.js: flow, travel, stretch, layers as options
- [ ] FX lab card fxlab/?m=rushfog
- [ ] Dev rows group in shared/devrows.js; per-toy values from shared/fx-presets.js
- [ ] Whiteout moves onto it; same frame at defaults; Tom looks
- [ ] Window seat moves onto it; same frame at defaults; Tom looks
- [ ] shared/AGENTS.md and the toy docs match
