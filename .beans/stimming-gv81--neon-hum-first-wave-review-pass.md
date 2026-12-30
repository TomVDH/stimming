---
# stimming-gv81
title: 'Neon Hum: first-wave review pass'
status: completed
type: feature
priority: normal
tags:
    - toy:neon
created_at: 2026-12-14T05:18:36Z
updated_at: 2026-12-14T09:38:35Z
parent: stimming-e74b
---

## Source
- Review: ____reviews/neon.json (2026-12-13). Master bean: stimming-e74b, section Neon Hum; Duplicates resolved gives the 10 walls.

## Stock (what the toy has today)
- Walls: Brick, Steel, Concrete, Tile, Sequins, Foam (Settings, Wall).
- Glow: its own dual-filter blur pyramid in neon/index.html, not shared/glow.js. Not in DEV_WIRES.
- Sound: Tone.js hum voices (lowpass 480 Hz), knock voices per wall.
- Resolution: pixelRatio() with the default 1.4 MP budget.
- Reset brings back the OPEN sign. No idle messages, no moth.

## Checklist
- [x] Fix: render at higher resolution by default
- [x] Fix: much quieter sound
- [x] Hum redone as a soft 50 Hz transformer buzz
- [x] Tray: colour, intensity and thickness (gas tray, Thickness bar slider, Intensity in Settings)
- [x] Better wall light (tube direction from the halo slope, gloss highlight)
- [x] 10 new walls: wet brick, wood panel, glass block, marble, plaster, poster wall, velvet, cinder block, pegboard, cork board
- [x] Messages that write themselves on idle and reset: OPEN LATE, NO VACANCY, STIMMING, GOOD NIGHT, HELLO FROM KOMODO
- [x] Easter egg: a flickering letter to tap and fix
- [x] Easter egg: a moth circling the brightest tube
- [x] Ask Tom: adopt shared/glow.js bloom in place of the toy's own copy (debt): yes, done (stimming-b7xn)
- [x] Tom checks the glow switch on screen (Tom, 2026-12-14: 'Looks right')

Walls done: all ten.

## Summary of Changes

Sharper default render; quieter sound and a soft 50 Hz hum; gas tray, Thickness slider, Intensity setting; wall light follows each face; ten new walls; self-writing signs on Reset and idle; failing-tube and moth eggs; glow on shared bloomChain (stimming-b7xn).
