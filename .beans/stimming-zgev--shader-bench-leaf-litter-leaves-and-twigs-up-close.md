---
# stimming-zgev
title: 'Shader bench: Leaf litter, leaves and twigs up close'
status: completed
type: task
priority: normal
created_at: 2026-12-26T11:51:53Z
updated_at: 2026-12-26T21:35:45Z
parent: stimming-sluc
---

Tom, 2026-12-26: "Build the leaves" (after: a new shared module with a Shader bench card, then Caustic pool uses it in `stimming-867q`).

One leaf or twig from its local point: outline, curl, veins, colour, roughness, light from behind and a wet film. WebGPU first, then WebGL2, from one front.

- [x] The front: `shared/litter-fx.ts`
- [x] WebGPU: `shared/litter-tsl.ts`
- [x] WebGL2: `shared/litter.ts`, the same picture
- [x] The card, with wiring, tips and Compare
- [x] Docs and tests
- [x] Tom's look at the card (2026-12-26: "Looks right")

## Result (2026-12-26)

- Kinds: beech, willow, maple and twig. Each piece is a formula, so no image loads.
- WebGPU against WebGL2, four states at 1200 x 840: the mean difference is 0.6 of 255, which is the dither; at most 0.001 % of the pixels differ by more than 12.
- WebGL2 GPU time for eleven pieces with their shadows, 1200 x 840, laptop: about 3.7 ms. The scene is still, so it draws on change only.
- Caustic pool does not use it yet (stimming-867q). Until then the card is on the no-toy list of tests/fx-standard.test.mjs.

## Summary of Changes

`shared/litter-fx.ts`, `litter-tsl.ts` and `litter.ts`: fallen beech, willow and maple leaves and twigs up close, on WebGPU and WebGL2, with the Leaf litter card.
