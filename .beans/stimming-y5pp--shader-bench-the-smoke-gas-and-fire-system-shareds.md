---
# stimming-y5pp
title: 'Shader bench: the Smoke, gas and fire system (shared/system-smokefire.ts)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-25T06:45:27Z
updated_at: 2026-12-25T07:02:27Z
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
- [x] A bench scene joins it on real modules: the Explosion card's WebGPU scene (shaderbench/nukebench.js), 2026-12-25. The scene keeps its own three suns and its own light on the smoke, and gives them as its day driver and light recipe; its Wind knob sets a steady makeConditions() wind with the same numbers as before (checked in Node at 0, 0.1, 0.55 and 1). Seen in the pane: the desert blast by day, lit as before. Not seen: dusk, night, ocean, underwater, a moved Wind knob.
- [ ] A toy joins it, in its own chat
