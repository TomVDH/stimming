---
# stimming-r3ci
title: 'Explosion card: nine more kinds, 7 to 15'
status: completed
type: task
priority: normal
created_at: 2026-12-25T00:21:26Z
updated_at: 2026-12-25T00:35:46Z
---

Tom, 2026-12-24: 'Kinds 7 to 15', from the list of 15. Earlier the same day: 'nah we gotta do better work per explosion here'. So each kind is looked at through its whole shot.

- [x] 7 Fireworks depot: coloured bursts inside white smoke
- [x] 8 Grain silo: a yellow dust flame runs from silo to silo
- [x] 9 Rocket on the pad: a white and orange cloud with burning trails
- [x] 10 Meteor airburst: a streak, a flash in the sky, a twin smoke trail
- [x] 11 Asteroid impact: a curtain of rock, a glowing crater, a ring of dust
- [x] 12 Moon blast: no air, a perfect fan of dust
- [x] 13 Implosion: all rushes in, stops, then bursts out
- [x] 14 Paint bomb: thick billows of pure pigment
- [x] 15 Frozen blast: time stops at the peak while the camera flies round it

## Summary of Changes
Nine kinds in `shared/explosion.ts`, each with its own timeline, place and pieces. New in the module: airless dust that follows exact arcs (`FAN_GLSL`), a shock from a burst in the air, an air sink, three pigments, a time stop. New in the card: snow, Moon and studio ground, four places, and flying pieces as an instanced mesh (up to 1600).
Seen in still pictures from first to last moment. Whole picture at 1020 x 1350 with a second session on the GPU: 4 to 9 ms for most, 12 for the asteroid, 16 for the Moon. Motion is for Tom's look.
