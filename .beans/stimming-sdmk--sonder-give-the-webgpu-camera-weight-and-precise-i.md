---
# stimming-sdmk
title: 'Sonder: give the WebGPU camera weight and precise interactions'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-21T19:44:49Z
updated_at: 2026-12-21T19:50:32Z
parent: stimming-46nv
---

Tom requested a UX-first rework of sway, camera controls and interactions.

## Summary of Changes

WebGPU camera catches the displayed view on press. Drag tracks directly, rejects sideways noise on a climb, and carries filtered release velocity into a short glide. Wheel and pinch zoom about the pointer or centroid. Soft sway slows while aiming and shrinks on long lenses. Restored seven Hand and weight Dev controls. Fixed a hold released between frames.

Native WebGPU QA: zero eye shift on interrupt, same floor and column through 250 to 404 mm, straight climb, catch, pinch to one-finger drag, right shift, tap and hold. 102 tests passed, 8 TODOs.
