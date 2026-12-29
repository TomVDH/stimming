---
# stimming-fdso
title: 'Shared FX: Explosion, billowing eruptions and a nuclear blast on the 3D gas, with its FX lab card'
status: completed
type: task
priority: normal
created_at: 2026-12-24T19:37:40Z
updated_at: 2026-12-24T19:50:56Z
---

Tom, 2026-12-24: 'can we make an eruption/explosion fx card lab thats based on the tech we use here for hte billows? again is this a shared card? Since the billows work nice I am wanting to try doing a nuke explo too'

- [x] shared/explosion.ts and shared/explosion-fx.ts: Volcano's billows, on shared/fluid3d.ts
- [x] shared/fluid3d.ts: an optional swell chunk and noise drift; Steelworks unchanged
- [x] Kinds: Eruption and Nuclear
- [x] Volcano runs on the module, same look
- [x] FX lab card
- [x] Tests, AGENTS.md, stack audit

## Summary of Changes
- `shared/explosion.ts`: Volcano's billows as a module, on `fluid3d.ts`, `volnoise.ts` and `smoke.js`. New for the blast: a ball, dust along the ground, sunlight, a height where the cloud stops, a soft fade for thin smoke.
- Volcano runs on it. After 10 s of gas the grid's numbers match the old code to the third digit.
- FX lab card Explosion: Eruption and Nuclear, day, dusk or night.
- Seen in still pictures; Tom judges the motion. Frame rate not measured: the pane was hidden.

## Nuclear tuned, 2026-12-24
Tom: tune it in the card. The cap now rolls into a ring with a flat, wide head; shorter lobe life ends the hanging rags; the stem stays straight; the clock runs at 0.7, so the ring forms in about 25 s.
