---
# stimming-hsre
title: 'Shared: PBR card for three.js toys (rooms, material presets, tone)'
status: draft
type: feature
created_at: 2026-12-13T22:43:49Z
updated_at: 2026-12-13T22:43:49Z
---

Tom (2026-12-13): we may need a PBR shared fx card. Draft only. No shared/ edit before Tom's yes (hard rule 3).

shared/environment.js is the raw WebGL2 runner; three.js toys have no shared PBR kit. Each toy builds its own PMREM room and tunes materials by hand.

## Proposal
A three.js module, shared/pbr.js, pinned three 0.170, plus an FX card in the desk.
- Rooms: PMREM environment factories, cached by name. Party, studio strips (chrome), soft sky, pool, dim forge. Each takes OKLCH colours.
- Material presets: foil metal, chrome, latex, glitter flakes (onBeforeCompile chunk), glow core, clear water (transmission), crust and crack emission.
- Tone: one exposure and tone-map default (AgX or ACES), with notes on which suits which preset.
- Lab: the Balloon letters ?lab (stimming-yims) is the proving ground; values that work there move into the card.

## Open for Tom
- [ ] Yes or no to shared/pbr.js
- [ ] Which toys adopt it first (Balloon letters, Foil, Kintsugi, Glass?)
- [ ] Tone-map default: AgX or ACES
