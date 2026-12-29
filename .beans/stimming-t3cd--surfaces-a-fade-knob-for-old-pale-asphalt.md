---
# stimming-t3cd
title: 'Surfaces: a Fade knob for old, pale asphalt'
status: completed
type: task
priority: normal
created_at: 2026-12-26T22:00:55Z
updated_at: 2026-12-26T22:05:32Z
parent: stimming-nbht
---

Tom, 2026-12-26: "Do the asphalt", then "Yes, add Fade" to this question: may I change the shared module for this? The lane in the East Van alley (stimming-ivh5) needs pale, dry, cracked asphalt, and the shared asphalt has one fixed colour, fresh and black.

- [x] `fade` in SURFACES_FX: 0 is fresh and black, 1 is old and pale grey. The default is 0, so no page changes
- [x] The Surfaces card shows it on asphalt
- [x] The alley takes it, dry, from FX_PRESETS

## Summary of Changes

- `fade` lifts the asphalt's colours from black tar to pale stone, spreads the fine net of cracks and straightens it. At 0 every term is the old one.
- The card shows Fade on asphalt only. `FX_PRESETS.eastvan` holds fade 0.9 and no standing water.
- WebGPU and TSL only, as the rest of the street's surfaces: the WebGL2 half waits in stimming-tcaj.
