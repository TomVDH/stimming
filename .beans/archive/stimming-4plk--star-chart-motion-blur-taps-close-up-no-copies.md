---
# stimming-4plk
title: 'Star Chart: light rays leave no stepped copies'
status: completed
type: bug
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T20:20:10Z
updated_at: 2026-12-14T20:11:19Z
parent: stimming-e35i
---


Tom (2026-12-06), with Cinematic mode on: 'seeing a lot of repeat ghosting and arraying of effects'. Cause: the POST motion blur took 8 fixed taps across the camera's move, so at 30 fps a zoom left 8 distinct copies of the loops and streaks. Fix: taps at most 4 px apart (up to 24) with a per-pixel interleaved gradient noise offset. Graphics pass: stimming-sl8z.

- [x] Find the cause (Tom's tab: cinematic 1, blur 0.55, blend 0.15, 30 fps)
- [x] Change the RAYS shader
- [x] A/B in a QA tab (rays at 3, the Sun's wide view)
- [x] Tom judges it live ('Both, commit them')
- [x] Doc line and commit

## Summary of Changes

The RAYS march in `starchart/render.js` starts each pixel at an interleaved gradient noise offset along its step, so the even steps no longer copy the bright limb and flare knots outward as rings and dotted lines. The doc's Light rays line says so. The Cinematic motion blur fix stays a follow-up.
