---
# stimming-z6v5
title: 'Train Ride and Border Run: first-wave review pass'
status: in-progress
type: feature
priority: normal
tags:
    - toy:trainride
    - toy:benelux
created_at: 2026-12-13T12:46:31Z
updated_at: 2026-12-15T02:48:34Z
parent: stimming-e74b
---

Tom's 2026-12-13 review asks for Train Ride (master bean stimming-e74b). Border Run (benelux/) runs the same trainride/src bundle: every change here reaches it too.

## Checklist

Fixes
- [x] The train starts on its own under reduced motion (Play calm): it rides at half speed instead of standing still
- [x] The motor whine only at or near top speed (above 80% of the set speed; needs Tom's ears)
- [x] Idle hum at stations: sound/idle.mp3 loops as the Stand hum layer below 6 m/s (needs Tom's ears)
- [ ] Stop sound: exists (stop.mp3 squeal, jolt, air); check it plays on every stop

Sound
- [x] More variety and ramp in sound: joints as four bogie hits, points vary with crossovers, a wider pitch climb, a slow track drift (Tom, 2026-12-13: "Sounds good")

Fidelity
- [ ] Cheap fidelity pass on stations and objects
  - [x] Station house: sky reflection in the panes by day, darker interior with a lit ceiling band, reveal shadows, grime under the sills, a splash band
  - [x] Shed figures (Border Run): faint rim by day, as on open platforms; then neutral grey ink via shared/figures.ts (stimming-5e4p)
  - [x] Benches: wooden slats with grain and weathering on steel legs; bins: green steel with a rim band and a slot
- [ ] Passing train: lit windows at night. Exists: lit saloons (trains/sides.ts) and their light in our cabin (uOppL). Ask Tom what is missing

New content
- [ ] Intercom: German-style announcements (Nächste Station, Wir kommen in X an). On hold: Tom, 2026-12-13: "leave the voice and intercom sign for now"
- [x] Frietkot silhouettes on open platforms: station/people.ts; a town busy, a village less, a halt least, fewer at night
- [x] Express: rushes through all stations, keeps going; exists as Tom describes (ride.ts nextStop), shared with Border Run
- [x] Contact sheet of all recurring geometry: a model bench at ?sheet after City lab, 29 kinds (Fable-built; Tom, 2026-12-13: "Commit it")
- [ ] Fidelity upgrades picked from the bench (Tom: trees, cars, ferry, train)
  - [x] Trees: lumpy crowns, cards all round, limbs, spruce needle tiers; leaf card streaks fixed (Tom, 2026-12-13: "Commit it")
  - [ ] Cars: through shared/cars.js, a cheap traffic version (stimming-issx). Paused 2026-12-13 at Tom's stop; no code yet. Next: Tom's go
  - [ ] Ferry
  - [ ] Passing train
- [ ] Border Run shares the bundle: check its trees (done in Train Ride), then each later upgrade, in Border Run too

Own bean, Tom's yes first
- [ ] Star Chart filmic filters and tone mapping, shared with Border Run (shared/)
- [ ] Slow TV notice (form not decided)

- [x] Passing-train night glow: mast lamps light the side from 4 m up, so the body stays dark; warm saloon, shaded seats, passengers. QA: ?still&oppat=-60 holds both trains (Tom, 2026-12-13: "Commit it")

- [ ] Wet pane trial (?pane=sim): tune the fog (Tom, 2026-12-14: 'this shader needs some fog tweaks still')
