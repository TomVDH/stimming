---
# stimming-fs0c
title: 'Sonder: cloud sheet lit by the city'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-15T08:44:40Z
updated_at: 2026-12-15T08:52:19Z
parent: stimming-msj1
---

Tom, 2026-12-15: "Yes, build it". Clouds from shared/sky.js skClouds(), city glow on the undersides.

- [x] Cloud sheet in sonder/sky.js, cover tied to rain and snow, none on the low tier
- [x] Dev rows: Cloud cover, City glow on clouds
- [x] Look and cost checked in the Browser pane
- [x] PR

## Summary of Changes

Sonder draws skClouds() from shared/sky.js, with the city glow on the undersides. Cover follows rain and snow. The low tier draws no clouds. Dev rows: Cloud cover (0.6), City glow on clouds (2). Cost: about 0.5 ms a frame at 1197x751, noisy.
