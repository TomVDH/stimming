---
# stimming-y5pp
title: 'Shader bench: the Smoke, gas and fire system (shared/system-smokefire.ts)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-25T06:45:27Z
updated_at: 2026-12-25T06:50:14Z
parent: stimming-sluc
---

Tom, 2026-12-24: 'Build it' to 'Shall I build the Smoke, gas and fire system next, so one call wires an explosion?' Plan step 10.

- [x] shared/system.ts: the core that both systems share; system-skyweather.ts keeps its calls
- [x] shared/system-smokefire.ts: makeSmokeFire(), adapters for Fire, Jet exhaust, Billows and Explosion
- [x] tests/system-smokefire.test.mjs
- [x] Wiring tab and the use map show the system
- [x] Guide section with code
- [ ] Tom looks; a toy adopts it in its own chat

## Built, 2026-12-24

Fire and Jet exhaust get the wind (u.wind, flat, times windGain). Billows and Explosion get the key light's direction and colour and the sky's light; Explosion gets the wind. Shade is worked out again only when the light moved by a visible step. The toy still steps each gas. from: env reads another system's signals, so a scene's drivers move once.
Checked with stub modules only (9 tests). No real module has run on it: no toy and no bench scene joins it yet. The wind's push on Fire and the brightness scales are untuned.
- [ ] A bench scene or a toy joins it on real modules
