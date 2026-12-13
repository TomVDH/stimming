---
# stimming-qo8d
title: 'Film shutter: sensible camera and scene controls'
status: completed
type: task
priority: normal
tags:
    - strand:fx
    - lane:claude
    - cheap:ui
    - score:13
created_at: 2026-12-08T07:10:41Z
updated_at: 2026-12-13T21:47:55Z
parent: stimming-h0i6
---


Tom, 2026-12-08: "allow for better more sensible controls for the camera etc"; he picked all four: a Move picker, real units on knobs, camera and scene speed apart, labelled Run rows.

- [x] Move: Pan, Sweep, Track, Orbit, Still, Hand (drag), each with its own Camera speed (deg/s or m/s)
- [x] Units: Shutter in degrees, blend and flicker in %, rolling shutter in ms, Bulb in s, weave in px, car in km/h, wheel turns a second
- [x] Scene speed apart from the camera
- [x] Rows: Run, Rate, Angle, Extra
- [ ] Tom looks

## Summary of Changes

Built and committed in the Camera card (fxlab/filmbench.js). Tom's look moves to the parent stimming-h0i6, one checklist for the whole card (2026-12-13 bean clean-out).
