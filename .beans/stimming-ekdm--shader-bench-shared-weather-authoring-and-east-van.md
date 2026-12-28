---
# stimming-ekdm
title: 'Shader bench: shared weather authoring and East Van Dev integration'
status: completed
type: task
priority: normal
created_at: 2026-12-28T06:23:59Z
updated_at: 2026-12-28T06:54:30Z
parent: stimming-sluc
---

Tom approved shared authoring on the Sky and weather card and East Van as first consumer.
- [x] Shared weather tuning, Auto and Manual, named presets and JSON
- [x] Sky and weather card and Weather link
- [x] East Van Dev integration and checks
- [x] Expand the shared preset list and check particle brightness against the selected profile.

## Summary of Changes

Added weatherTuning and weatherSheet. Sky and weather composes 49 controls across nine groups. East Van uses 53 controls including its inlet fog. Auto follows the scene recipe. Manual values survive Storm and Fog changes. Added 25 looks, JSON transfer and a Wiring example.

Verified the bench in WebGL2, the Vista in WebGPU and WebGL2, all 25 presets, 250 focused tests, shared and scene type checks. Repository suite before the last ten presets: 2221 pass, 8 existing Sonder todos. The repository type check still sees four unrelated generated system JS files.

NEXT: Tom to review timed weather changes and precipitation effects on surfaces. Ocean review is in a separate session.
