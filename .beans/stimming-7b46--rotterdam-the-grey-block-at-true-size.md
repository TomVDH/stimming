---
# stimming-7b46
title: 'Rotterdam: the grey block at true size'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-28T03:50:06Z
updated_at: 2026-12-28T08:15:10Z
parent: stimming-9wkx
---

Stage 1 of Rotterdam Centraal (`stimming-9wkx`). Tom, 2026-12-27: "Yes, build it grey".

- [x] The map file from the map data: `transit/bake/rotterdam.py` writes `transit/src/rotterdam/map.ts`
- [x] Levels and sizes in `dims.ts`, with a test
- [x] The grey block: ground, Weena with its tunnel, tracks, platforms, passage, hall, glass roof, metro station, bicycle park, tram stop, office block
- [x] The first view over the Weena
- [x] Opens at `?place=rotterdam`, with word to the Transit hub session
- [x] Looked at beside photographs, and timed
- [x] README, toy doc, credits
- [x] Tom's look: "ok", 2026-12-28

## Notes

It opens at `?place=rotterdam` only, as a trial: the tray leaves it out until Tom wants it there.
The block is 260 m wide, not 270: past X 250 the foot of the 91 m tower would stand on it as a thin slice.
The metro station and the bicycle park are built, but no view shows them. The question to Tom stands in `stimming-9wkx`.
A new piece of code, `layer.ts`, cuts rooms at any angle out of flat layers. Antwerp and Cologne could use it too: then it moves to `transit/src/`.

## Summary of Changes

The grey block of Rotterdam Centraal at true size: map file, levels, ground, tunnel, tracks, platforms, hall, metro station, bicycle park and office block. It stands in the Place tray.
