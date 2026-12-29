---
# stimming-y4rj
title: 'Surge: a dense cloud that runs over the ground (shared)'
status: in-progress
type: task
created_at: 2026-12-25T12:27:17Z
updated_at: 2026-12-25T12:27:17Z
parent: stimming-sluc
---

Tom, 2026-12-25: 'Yes, next: ash cloud'. Design: docs/plans/volcano-krakatoa.md, Shared work. A dense cloud that runs over the ground: an ash flow, a snow avalanche, a dust front.

- [x] `surge-map.ts`: when the front reaches each place, from the slopes (energy line); no renderer
- [x] `surge-tsl.ts`: the cloud on WebGPU
- [x] `surge.ts`: its WebGL2 twin, the same front
- [x] A Shader bench card with its own hills, its wiring and code
- [x] Tests; `shared/AGENTS.md`, `shared-fx.md` and the bench data are true
- [ ] Tom's look at the card

## Notes

- The card runs at 60 fps; seen with all three presets, by day, dusk and night.
- The card has no WebGL2 scene, so its backend switch is hidden. Volcano shows the WebGL2 twin.
