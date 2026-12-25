---
# stimming-mdua
title: 'Terrarium: sound (mist hiss, drop ticks, a faint swell)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-25T00:25:39Z
updated_at: 2026-12-25T00:29:02Z
---

Tom, 2026-12-24: "Build the sound". The plan (docs/plans/terrarium.md, Sound) names three layers. Muted by default. No other layer.

- [x] Mist: a soft pump hiss while the mist is held
- [x] Drops: small wet ticks on glass while the spray lands
- [x] The green waking: one faint airy swell per wake
- [x] Idle: no running audio nodes; a hidden tab cuts the sound
- [x] Check in the browser pane: nodes run and end, console clean
- [ ] Tom listens

## Checks (2026-12-24, browser pane, 1211 x 908, Standard)

One press of M with sound on: 2 noise sources (hiss, swell) and 5 ticks start; all end by 6.3 s; the context suspends when the tick loop stops. `quiet()` ends every node. Console clean. Not checked: a hidden tab, reduced motion, a long hold. No agent heard the sound.
