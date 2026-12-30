---
# stimming-mdua
title: 'Terrarium: sound (mist hiss, drop ticks, a faint swell)'
status: completed
type: task
priority: normal
tags:
    - toy:terrarium
created_at: 2026-12-25T00:25:39Z
updated_at: 2026-12-25T00:33:41Z
---

Tom, 2026-12-24: "Build the sound". The plan (docs/plans/terrarium.md, Sound) names three layers. Muted by default. No other layer.

- [x] Mist: a soft pump hiss while the mist is held
- [x] Drops: small wet ticks on glass while the spray lands
- [x] The green waking: one faint airy swell per wake
- [x] Idle: no running audio nodes; a hidden tab cuts the sound
- [x] Check in the browser pane: nodes run and end, console clean
- [x] Tom listens (2026-12-24: works)

## Checks (2026-12-24, browser pane, 1211 x 908, Standard)

One press of M with sound on: 2 noise sources (hiss, swell) and 5 ticks start; all end by 6.3 s; the context suspends when the tick loop stops. `quiet()` ends every node. Console clean. Not checked: a hidden tab, reduced motion, a long hold. No agent heard the sound.

## Summary of Changes

`terrarium/sound.js` holds three layers on the shared audio kit: a mist hiss while the mist is held, drop ticks while the spray lands, one swell per wake. `terrarium/main.js` drives them. Sound is muted by default; the context sleeps when the jar settles; a hidden tab or a mute cuts every node.
