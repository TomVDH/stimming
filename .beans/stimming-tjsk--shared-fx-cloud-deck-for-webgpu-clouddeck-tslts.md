---
# stimming-tjsk
title: 'Shared FX: cloud deck for WebGPU (clouddeck-tsl.ts)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-20T07:28:27Z
updated_at: 2026-12-20T11:05:45Z
parent: stimming-nbht
---

Plan: docs/plans/fxlab-scenes.md. Part of stimming-iqo7. Tom picked it, 2026-12-19. Tom looks before it lands.

## 2026-12-20

Built: shared/clouddeck-tsl.ts, on WebGPU and WebGL2, in the Albedo scene (look c). Tom: "these clouds are great".

- [x] The low deck, with the shapes of clouddeck.ts; each sample takes the sun at its own height
- [x] A high sheet, 7 km up: red from below after sunset
- [x] Shadows on city, bay, terrace and haze; clouds in the water, the glass and the fill light
- [x] Cover, high cloud, pattern and speed knobs; the history blend does not smear at speed
- [ ] A card, or a model on the Clouds card (agree with the FX front session)
- [ ] A frame-time check on a slot from Tom

three keeps a layout function with the texture names of its first material: each pass makes its own with shapes().
