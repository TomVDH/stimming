---
# stimming-qm3l
title: 'Deep Field: rebuild the Milky Way for visual review'
status: in-progress
type: task
priority: normal
tags:
    - stimming-sluc
created_at: 2026-12-27T07:17:27Z
updated_at: 2026-12-27T07:49:09Z
---

Tom chose Redo the visuals. Keep the catalogue and facts. Start with the Milky Way, then show it for review. Shader bench notice (stimming-sluc): supply new Milky Way arm, dust and star distribution data to the existing disc renderer. No new shader or shared edits.
- [x] Reshape the bar, clouds and lanes
- [x] Align the young clusters and check zoom stops
- [x] Test and show the first object

Tom: poor frame rate zoomed into the ring, and two arms dominate. Shader bench notice (stimming-sluc): tune the existing disc march sample budget and render its volume at reduced resolution under load. No new shader. Restore four arms and measure the tilted long lens.

Four long arms and a local spur. WebGPU long lens, 1125 x 820, tilt 78 degrees, 18-render batches: 7.7 to 9.9 ms Standard, 41.8 to 50.2 ms High. Checked close canvas sizes 375 x 812, 812 x 375 and 1280 x 800. Deep Field type check and 18 tests pass including the pending nova tests. Repo check reports shared system and throughgl errors. NEXT: Tom reviews the Milky Way before the next object. WebGL2 remains unverified.

Tom approved a source-based revision. Shader bench notice (stimming-sluc): revise the Milky Way map data and bar parameters, use the existing renderer.
- [x] Check published geometry and separate extrapolated arms
- [x] Test the geometry, inspect the result and repeat the close-view timings

## Summary of Changes

Replaced the hand-drawn arm paths with the six Reid et al. (2019) spiral fits. The 8.15 kpc aim, 30 degree in-plane bar angle, longer Local Arm and inferred far-side links are documented with sources in docs/toys/deepfield.md. No catalogue edits.

WebGPU and WebGL2 both showed the Milky Way at full and long stops. WebGL2 reached the scene within 48 s here; the older stall did not reproduce. WebGPU 1125 x 820, 78 degrees, two 18-render batches per mode at the new solar aim: Standard 9.25 and 9.68 ms/render; High 51.69 and 51.91 ms/render. Build, bundle syntax, Deep Field type check and all 21 Deep Field tests passed, including five from the separate nova work.

NEXT: Tom reviews the reconstruction before work on the next object.
