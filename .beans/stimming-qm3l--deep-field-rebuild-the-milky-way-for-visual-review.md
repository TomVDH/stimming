---
# stimming-qm3l
title: 'Deep Field: rebuild the Milky Way for visual review'
status: in-progress
type: task
priority: normal
tags:
    - stimming-sluc
created_at: 2026-12-27T07:17:27Z
updated_at: 2026-12-27T07:27:20Z
---

Tom chose Redo the visuals. Keep the catalogue and facts. Start with the Milky Way, then show it for review. Shader bench notice (stimming-sluc): supply new Milky Way arm, dust and star distribution data to the existing disc renderer. No new shader or shared edits.
- [x] Reshape the bar, clouds and lanes
- [x] Align the young clusters and check zoom stops
- [x] Test and show the first object

Tom: poor frame rate zoomed into the ring, and two arms dominate. Shader bench notice (stimming-sluc): tune the existing disc march sample budget and render its volume at reduced resolution under load. No new shader. Restore four arms and measure the tilted long lens.

Four long arms and a local spur. WebGPU long lens, 1125 x 820, tilt 78 degrees, 18-render batches: 7.7 to 9.9 ms Standard, 41.8 to 50.2 ms High. Checked close canvas sizes 375 x 812, 812 x 375 and 1280 x 800. Deep Field type check and 18 tests pass including the pending nova tests. Repo check reports shared system and throughgl errors. NEXT: Tom reviews the Milky Way before the next object. WebGL2 remains unverified.
