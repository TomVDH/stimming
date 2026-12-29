---
# stimming-wcvd
title: 'Planetarium: Uranus, the ice giant on its side'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T04:08:03Z
updated_at: 2026-12-14T20:10:41Z
parent: stimming-f492
---


Uranus as a world in Planetarium, after Saturn's moons (the plan session's queue: Uranus, then Titan; Tom: 'next we want uranus and we want titan').

## Checklist

- [x] WorldId, WORLDS, ORDER: true size, flattening, the IAU north pole at 82.23° and a backward day of 17.25 h (97.77° to the orbit)
- [x] Facts: the card and article rows (NASA fact sheet)
- [x] A tray glyph: a disc and a ring seen near face-on
- [x] The view box (FRAME)
- [x] Two camera cuts: Pole on, Departing crescent
- [x] The look, one change at a time: pale cyan haze, faint bands, the bright polar cap
- [x] Ask Tom: the true season (2026: the Sun near 70° N) or the shared lean (Tom: "yes uranus good for now": the shared lean stays)
- [x] Toy doc rows; build and check 0 errors; WebGPU and ?gl at 1280; 812 x 375 (375 x 812 shows the site mobile gate); reduced motion not run
- [x] Tom's yes, then commit and push

## Summary of Changes

Uranus joins the tray under Ice giants: true size, flattening, the IAU north pole at 82.23° with a backward day of 17 h 14 min 52 s. world/uranus.ts draws a pale cyan disc, faint bands and the summer north cap from a profile (world/uranusbands.ts), with faint streaks drifting on Sromovsky's winds in two cross-faded phases, no render targets. Card facts, a tray glyph with an upright ring, a FRAME box and two cuts (Pole on, Departing crescent). Tests: tests/planetarium-uranus.test.mjs. Follow-ups: the true season (Sun near 70° N), the rings, the shared ice giant module for Neptune.
