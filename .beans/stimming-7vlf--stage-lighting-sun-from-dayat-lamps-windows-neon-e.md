---
# stimming-7vlf
title: 'Stage: lighting: sun from dayAt(), lamps, windows, neon, environment'
status: in-progress
type: task
priority: high
tags:
    - lane:claude
    - score:18
    - strand:fx
created_at: 2026-12-08T05:06:22Z
updated_at: 2026-12-10T08:37:13Z
parent: stimming-rmap
blocked_by:
    - stimming-cr34
---

Procedural, no asset files. Tom looks.

- [x] Build
- [ ] Tom looks

## Build notes (2026-12-10)

buildStage(THREE, { hour = 18.2 }) now drives every light from shared/daytime.js's dayAt(): the directional sun takes dayAt's key direction, light colour and level; the hemisphere takes its zenith ambient; the street lamp brightens as lamps rises; the facade windows' emissive follows it too. The corner shop gains a cyan HOTEL neon (emissive canvas sign and its own point light), and the builder returns an equirect environment texture of the same dusk sky, which the spike page applies at intensity 0.4 on all three paths.

The spike page still passes 7 of 7 checks with a clean console (mean luminance A 46.6, B 46.1, C 46.3). All four stage children are built; rmap awaits Tom's looks, then cqs5 puts the cards on the stage.
