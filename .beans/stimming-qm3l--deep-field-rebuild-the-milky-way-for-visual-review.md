---
# stimming-qm3l
title: 'Deep Field: rebuild the Milky Way for visual review'
status: in-progress
type: task
priority: normal
tags:
    - stimming-sluc
    - toy:deepfield
created_at: 2026-12-27T07:17:27Z
updated_at: 2026-12-27T23:39:19Z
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

Tom (54960.jpeg): edge-on close views show a woven lattice. Approved sample and bake correction. Shader bench notice (stimming-sluc): adjust the existing Milky Way march and its bake only; no new effects or shared edits.
- [x] Replace the regular offset, prefilter distant dust and light, and increase sampling for grazing paths
- [x] Compare fixed camera crops and timings against the old shader, check both backends and tests

The Milky Way bakes mean dust cover and light into the existing texture. Blue-noise offsets remove the diagonal lattice. Fixed foreground spacing removes stripes inside dense clouds. Star sight lines stagger on long paths. No change to the catalogue or the other discs’ settings.

The WebGPU volume alone, 544 x 400, Standard, fixed camera, 14-render batches: 30 degrees 7.70 to 9.17–9.41 ms, 78 degrees 8.34 to 3.44–3.59, 90 degrees 6.42 to 4.51–4.56. Mean absolute horizontal second difference (half scale, log green) in the edge-on crop fell from 0.3632 to 0.0094. At 1125 x 820 the full WebGPU frame time varied under load. With the animation loop paused, Standard at 90.14 degrees took 20.73–24.97 ms. High with the loop running took 130.66–136.15 ms in that view.

Checked WebGPU and WebGL2 at 78, 89, 90 and 90.14 degrees, including close zoom inside a cloud. Also checked portrait, landscape and desktop canvas sizes. Both consoles clean. Build, syntax, Deep Field type check and all 23 Deep Field tests passed, including five from the separate nova work.

NEXT: Tom reviews the corrected Milky Way before the next object.

Tom chose Whole galaxy: a distinct golden bar, thicker inner bulge, dark filaments, scattered blue clusters and sparse pink gas. Keep published positions. Shader bench notice (stimming-sluc): update Milky Way data and the corresponding branch of the existing disc renderer only.
- [x] Compare full and edge views with observations and Gaia reconstruction
- [x] Refine central light and arm populations
- [x] Check geometry, visuals and performance on WebGPU and WebGL2

Whole galaxy: added a 399,360-byte mirrored bar light bake with a thicker inner bulge, thin ends, and less highlight clipping at grazing angles. Split dust lanes, added faint sheared clouds and scattered blue and pink associations. Corrected samples that fell beyond the disc rim on long star sight lines. Kept the published arm fits and Sagittarius gap. References and matched WebGPU captures: docs/toys/deepfield.md, docs/qa/deepfield-milky-way-qm3l.jpg. No imported textures.

Build, syntax, Deep Field type check and all 26 Deep Field tests pass (five from pending nova work). WebGPU and WebGL2: 30 and 90 degrees full, 78 degrees long, 90.14 degrees at zoom 0.255. Canvas checks at 375 x 812, 812 x 375, 1280 x 800. At 960 x 760 Standard, WebGPU varied with load (6.59–38.19 ms per render across batches of ten); final warm close batches averaged 6.59–7.90 ms versus 6.58–11.82 before. WebGL2 with a final pixel readback: 11.55–17.11 ms per render in batches of eight. No fixed speed improvement claimed.

NEXT: Tom reviews the whole Milky Way. Hold further changes to close views, camera movement and other galaxies for review.
