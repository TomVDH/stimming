---
# stimming-xp72
title: 'Planetarium: Dev Frames sliders for frame blending and motion blur, as in Star Chart'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T10:09:41Z
updated_at: 2026-12-14T20:10:16Z
parent: stimming-aenj
---


Tom, 2026-12-07: asked if Planetarium's Dev mode has motion blur and frame blending sliders, as Star Chart does. It does not.

- [x] Tom picks which Motion choices the sliders act on: As Star Chart
- [x] Dev > Frames: Frame blending (0 to 0.9, step 0.05) and Motion blur (0 to 1, step 0.05), stored
- [x] post.ts reads both values
- [x] Check live in the pane, console clean, type check clean
- [x] Doc lines in docs/toys/planetarium.md
- [x] Commit through tools/commit.sh

## Summary of Changes

Dev > Frames holds Frame blending and Motion blur, off by default. They act on Lively and Slow. Film keeps 0.15 and 0.55. A probe camera turns both off. A gap over 250 ms drops the last frame, so a held frame does not trail into the next.
