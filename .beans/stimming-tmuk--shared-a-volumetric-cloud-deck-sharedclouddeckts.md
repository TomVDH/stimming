---
# stimming-tmuk
title: 'Shared: a volumetric cloud deck (shared/clouddeck.ts)'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-07T00:36:41Z
updated_at: 2026-12-18T07:42:02Z
parent: stimming-vqjw
---


Tom, 2026-12-06: "weather looks kind of waful -- how do we do it in window seat and train ride and railgun and calaeno etc", then "Shared module".

One volumetric cloud deck for the toys, driven by shared/weather.js weather(k). Testbeds (Tom, 2026-12-06): Albedo first, then Flare Stack and Tarp wrap.

Sources, from the cloud survey (2026-12-06):
- Flare Stack's slab (flarestack/src/scene/sky.ts): the base; three.js 0.170, true metres, shared/volnoise.ts.
- Window seat's deck (window/shader.js deckDens, deckLight, deck): shapes and light. Tom likes these clouds.
- Tornado alley's deck from below (tornado/main.js deckN, stormLit): the storm end. Flare Stack's W1 storm deck (stimming-ficy) is the same part.
- Tornado alley and Gas giant: a low-res march with history; a bake of the far sky.

- [x] Plan: docs/plans/clouddeck.md
- [x] Step 1: shared/clouddeck.ts, the deck march at low res with history; Albedo's 2D sheet goes
- [x] Step 2: the city under the deck: cover dims the sun; cloud shadows on the walls
- [x] Colour blending try (bluer shade, flat creases) went back: flat white blobs that popped (Tom: "we had better before")
- [x] Denoise: the history averages about twenty frames; the first frames take an even share (Tom: "cloud denoising etc")
- [x] Tone curve (uCdTone) for hosts with no frame curve; Albedo 2.5: no clipped cream, no black cores (Tom: "blending SO off")
- [ ] Step 3: the storm end: a low ragged deck from below (with stimming-ficy W1)
- [ ] Flare Stack and Tarp wrap take the module, each in its own chat
- [x] Tom's verdict on steps 1 and 2: "very impressive" (2026-12-06)
