---
# stimming-9n5m
title: 'Shared: Rushing fog, a streaming extension of fogvolume.js with its FX lab card'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-14T09:31:13Z
updated_at: 2026-12-18T07:42:03Z
parent: stimming-vqjw
---


Tom's yes, 2026-12-14 (Whiteout chat). Extend shared/fogvolume.js; no new module.

What: near-field fog that streams past the camera. Noise stretched along a flow direction, advected by a travel offset, marched in short jittered steps near the eye. Optional layers: ground drift (low, fast streaks), gust fronts (a delay by distance downwind), curtains (thin sheets along the flow), banks (large slow blobs). The host defines the light only.

Copies it retires: whiteout/shaders.js (DENS: dens, gustAt, the haze march); window/src/shader.ts (wispDens, nearFog; wing3.ts repeats the field). See stimming-y6mo.

## Checklist
- [x] Read docs/standards/shared-fx.md, shared/AGENTS.md (Files), fogvolume.js and its users
- [x] Streaming density in fogvolume.js: flow, travel, stretch, layers as options
- [x] FX lab card fxlab/?m=rushfog (screenshots to Tom 2026-12-14: docs/qa/rushfog-*.jpg; Tom, 2026-12-14: "Look is right")
- [x] Dev rows group in shared/devrows.js; per-toy values from shared/fx-presets.js
- [ ] Whiteout moves onto it; same frame at defaults; Tom looks
- [ ] Window seat moves onto it; same frame at defaults; Tom looks
- [ ] shared/AGENTS.md and the toy docs match


## Notes
- RUSH_FOG takes the host's noise (rfNoise), gust (rfGust) and light (rfLight). Whiteout's tail haze past 170 m stays with the host.
- Window seat parity: its last step used min(dt, t1 - t); the module uses the full dt. Check on the move.
