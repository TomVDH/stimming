---
# stimming-qteo
title: 'Stage: street, buildings and materials'
status: completed
type: task
priority: high
tags:
    - lane:claude
    - score:18
    - strand:fx
created_at: 2026-12-08T05:06:22Z
updated_at: 2026-12-10T08:29:07Z
parent: stimming-rmap
blocked_by:
    - stimming-cr34
---

Procedural, no asset files. Tom looks.

- [x] Build
- [x] Tom looks (2026-12-10, "ok")

## Build notes (2026-12-10)

stage.js now builds the full street corner: asphalt with a procedural grain, pavement and kerb, centre-line dashes, a stop line and a crossing, four back-row buildings and two on the side street, each with a canvas-drawn facade (brick or plaster, window frames, some windows lit warm on an emissive map, a shopfront on the corner), and parapets. The spike's lamp, lights, camera and background are unchanged; distance, props and lighting stay with w1xu, e6vi and 7vlf.

Everything is seeded and procedural, no asset files; the builder's signature and return shape are unchanged. The spike page still passes 7 of 7 checks on all three paths with a clean console (mean luminance A 51.1, B 50.6, C 50.6). Awaiting Tom's look in the spike-stage.html tab.
