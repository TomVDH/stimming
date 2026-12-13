---
# stimming-z6v5
title: 'Train Ride: first-wave review pass'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-13T12:46:31Z
updated_at: 2026-12-13T20:05:59Z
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
- [ ] More variety and ramp in sound

Fidelity
- [ ] Cheap fidelity pass on stations and objects
- [ ] Passing train: lit windows at night

New content
- [ ] Intercom: German-style announcements (Nächste Station, Wir kommen in X an)
- [x] Frietkot silhouettes on open platforms: station/people.ts; a town busy, a village less, a halt least, fewer at night
- [ ] Express: rushes through all stations, keeps going (exists; check against Border Run)
- [ ] Contact sheet of all recurring geometry (Fable-led pass; order: Claude decides)

Own bean, Tom's yes first
- [ ] Star Chart filmic filters and tone mapping, shared with Border Run (shared/)
- [ ] Slow TV notice (form not decided)
