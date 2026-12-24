---
# stimming-w1lx
title: 'Shared: faux global illumination effect (from Rose window)'
status: completed
type: feature
priority: normal
created_at: 2026-12-13T12:27:26Z
updated_at: 2026-12-23T23:02:48Z
parent: stimming-e74b
---

Tom (2026-12-13): faux GI as a shared effect first, from Rose window. Needs Tom's yes before any edit in shared/ (hard rule 3).

Candidate: lift Rose window's sun-through-glass light map, window lamp and coloured bounce into a shared module (projector light through a coloured mask, plus one bounce point).

## Checklist

- [x] Tom's yes for `shared/` (2026-12-23: "Build the bounce light")
- [x] `shared/probegi.ts` and its front `shared/probegi-fx.ts`
- [x] FX lab card `?m=probegi`, with Compare and three outputs
- [x] Dev rows through `DEV_ROWS.probegi`; toy numbers in `shared/fx-presets.js`
- [x] Rose window is the first toy

## Summary of Changes

- Probe GI: a grid of light probes for a still distance-field scene, on raw WebGL2. It replaces the plan of one bounce point.
- Screen light stays the effect for WebGPU toys. It reads the frame, so it could not run in Rose window.
- The sun light map and the window lamp stay in Rose window: they are that toy's own light.
