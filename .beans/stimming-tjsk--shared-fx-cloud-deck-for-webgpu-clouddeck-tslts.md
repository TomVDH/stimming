---
# stimming-tjsk
title: 'Shared FX: cloud deck for WebGPU (clouddeck-tsl.ts)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-20T07:28:27Z
updated_at: 2026-12-20T12:41:23Z
parent: stimming-nbht
---

Plan: docs/plans/fxlab-scenes.md. Part of stimming-iqo7. Tom picked it, 2026-12-19. Tom looks before it lands.

## 2026-12-20

Built: shared/clouddeck-tsl.ts, on WebGPU and WebGL2, in the Albedo scene (look c). Tom: "these clouds are great".

- [x] The low deck, with the shapes of clouddeck.ts; each sample takes the sun at its own height
- [x] A high sheet, 7 km up: red from below after sunset
- [x] Shadows on city, bay, terrace and haze; clouds in the water, the glass and the fill light
- [x] Cover, high cloud, pattern and speed knobs; the history blend does not smear at speed
- [x] The front, CLOUDDECK_FX, with Dev rows; deck.set() takes its keys
- [x] The Clouds card's drawing file: fxlab/cloudsbench.js on fxlab/scenes/card.ts, which makes any lab scene a card
- [ ] The card's hook-up in cards.js, frame.js, panel.js, rows.js and index.html: a tested patch waits in the side-session notes (clouds-card-hook.py) for the FX front session (stimming-8iij), which has those files open
- [ ] Tom's look at the card
- [ ] A frame-time check on a slot from Tom

three keeps a layout function with the texture names of its first material: each pass makes its own with shapes().

## 2026-12-20, grain in a camera move

The march kept one grain pattern while the camera moved, so cloud edges speckled. The pattern now turns every frame, and a moving view keeps 16 frames, not 8.

## Hook-up, 2026-12-20

The Clouds card stands in fxlab/cards.js with two models: Cloud deck (clouddeck-tsl.ts, in the Albedo scene) and Cloud light (clouds.js). Checked on WebGPU and WebGL2.
