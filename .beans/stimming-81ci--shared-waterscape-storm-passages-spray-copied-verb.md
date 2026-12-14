---
# stimming-81ci
title: 'Shared waterscape: Storm Passage''s spray copied verbatim for the crest plumes'
status: completed
type: feature
created_at: 2026-12-14T03:36:59Z
updated_at: 2026-12-14T03:36:59Z
---

Tom, 2026-12-14: 'JUST FOLLOW THE VERBATIM IMPLEMENTATION THAT HAPPENED IN GITHUB'.

## Summary of Changes

shared/stormspray.ts: generated from Storm Passage (d19e7d5) spray.ts lines 19-101 (Droplets) and 128-211 (crest, breakers), spindrift.vert/frag and common.glsl, byte for byte. Six marked changes: imports and math helpers; World uniforms with the lamps out of reach; modelMatrix in the vertex shader; tone map and colour space at the end of the fragment shader; uLightK on the colour (our foam colour over its 0.69, so the spray keeps its ratio to the foam); update() without bow wash and rain hits (they need a vessel).
waterscape.ts: feeds it our sea in its swell band's layout (height, push, whitecap: FFT fold memory and roller caps), its height() is our visible surface, and its group turns so its breeze blows down our wind. seasplash keeps only the leg splashes; its 3x cover is gone.

Check at the card's default view: about 180 plumes live, 26 in view, on the crest lines, but faint at that distance.
