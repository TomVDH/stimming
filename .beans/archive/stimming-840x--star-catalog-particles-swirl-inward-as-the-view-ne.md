---
# stimming-840x
title: 'Star catalog: particles swirl inward as the view nears a black hole'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-11-25T03:26:05Z
updated_at: 2026-12-14T20:13:38Z
parent: stimming-e35i
---


Tom, 2026-11-24: "as we come closer -- can we have a type of particle effect swirl inward (the way we have it with galaxy)".

- [x] Read how galaxy/ swirls its particles in (WebGPU compute; tde.js carries the same idea in WebGL2)
- [x] Particles on bent orbits, growing as the zoom nears (infall.js; full view inward, Tom 2026-12-06)
- [x] Show, Tom looks

- [x] Dev rows: Swirl amount, Swirl light
- [x] Doc lines in docs/toys/starchart.md

## Summary of Changes

- New `starchart/infall.js`: 6,000 particles on Paczyński-Wiita orbits; a spin drag winds them into the hole over about four minutes.
- The TDE pass draws them as six one-pixel dots each (36,000), with a short faint trail; they lens, occlude and Doppler-beam.
- They keep the scene clock, so they turn with the disc clouds; Calm runs them at 0.4.
- None at the full view; they fade in from z 1.4 to full light at z 0.5, with the hot inner ring.
- Dev rows: Swirl amount, Swirl light. Off under reduced motion; no work when the toy sleeps.
