---
# stimming-acsk
title: 'Planetarium: a radio voice per world, synthesized'
status: todo
type: task
priority: deferred
tags:
    - toy:planetarium
created_at: 2026-12-07T09:06:44Z
updated_at: 2026-12-14T20:12:53Z
parent: stimming-g1wh
---


Tom: 'we need some sound per object here for planetarium', then 'sure the radio sound..' (2026-12-07). Each world gets its own radio voice, made in code, no files. Over the rumble, crossfades on a world switch, muted by default. One world at a time; Tom judges each by ear.

- [x] Earth: dawn-chorus chirps and lightning whistlers
- [x] Jupiter: crackling decametric bursts (Tom: 'Sounds right, commit')
- [x] Saturn: warbling kilometric radiation (Tom: 'Sounds right, commit')
- [x] Uranus and Neptune: Voyager 2's hiss and tones
- [x] All five sung through vowel formants (Tom: 'Sounds right, commit')
- [x] Other bodies: Tom picked 'Yes, as proposed': Mercury a thin fast chorus; Venus a low wavering hum; Io Jupiter's voice louder; Titan Saturn's voice softer; Mars, Moon, Phobos, Pluto and the exoplanets silent
- [x] Mercury, Venus, Io, Titan (Tom: 'Sounds right, commit')
- [x] Crossfade on a world switch

## Summary of Changes

Every world with a recorded radio voice sings it in code over the rumble: Earth, Jupiter, Saturn, Uranus, Neptune, Mercury and Venus; Io and Titan take their world's voice at their own level. A world switch crossfades over 1.5 s.

## Parked

Tom, 2026-12-07: 'lets take off the radio songs altogether for now -- just rumble'. The voice code left sound.ts; the rumble and its zoom curve stay. Every voice is in git history: sound.ts before the parking commit (parent 9a95bf0d).
