---
# stimming-h0up
title: 'Star Chart: Cinematic mode locks 30 fps, blend 0.15, motion blur 0.55'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T19:47:20Z
updated_at: 2026-12-14T20:07:12Z
parent: stimming-e35i
---


Tom, 2026-12-06: a Settings switch, Cinematic mode, locks the Frames dev rows to frame cap 30, frame blending 0.15, motion blur 0.55. Testing now.

- [x] Settings toggle in Picture, off by default
- [x] The lock overrides the three Frames rows
- [x] Check in a QA tab
- [x] Doc line in docs/toys/starchart.md

## Summary of Changes

A Settings switch, Cinematic mode (Picture, off by default), locks frame cap 30, frame blending 0.15 and motion blur 0.55 through fv() in main.js. QA on port 8001: with it on, the toy drew about 30% of the frames; console clean.
