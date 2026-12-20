---
# stimming-hpb8
title: 'Albedo: the quay view, from the FX lab scene'
status: in-progress
type: task
priority: normal
created_at: 2026-12-20T08:00:11Z
updated_at: 2026-12-20T09:51:00Z
parent: stimming-nbht
---

Tom, 2026-12-19: 'spin a subsession up to bring any improvements we do to the albedo scene to the toy if it's good -- the quay view for isntance'.
Only parts Tom approved go in. Approved so far: the quay view and the far city.

- [x] No other session edits albedo/ (checked every worktree, 2026-12-20)
- [x] Compare the toy with the lab scene
- [x] Tom picked A. Draw the near layer in the toy's renderer.
- [x] Open on the quay with the lab sun path. Keep Skyline second.
- [x] Terrace, parapet, rail, lamp, block and red pipe in front of the bay
- [x] The sun's shadow map on the city
- [ ] Runs at day, 17:10 and night; weather, ocean, clouds, mirror, rain, 24 h slider kept
- [ ] Reduced motion, idle page, Standard quality, phone frame
- [x] docs/toys/albedo.md
- [ ] Tom's yes

## Findings (2026-12-20)

- Route A recommended: B has no WebGPU half for the sea, the foam, the spray or the cloud deck.
- The toy's sun at 17:10 stands 129 degrees left, behind the camera; the lab scene's stands 41 degrees left. The approved light needs the lab's turn.
- Tom approved the build. Show the first running picture before refinements.

## First look

- The worktree serves `http://localhost:8012/albedo/?dev`. Press V to switch between Quay and Skyline.
- Both views use the toy's WebGL renderer and weather. Quay opens at 17:10. The first pass uses standard Three.js materials for the terrace.
- The camera and scene checks used Three.js in Node with a stand-in renderer. They covered both views, day and night, shadow updates, the lamp and the sun's bearing. The lamp stays in frame at 1280 × 800, 375 × 812 and 812 × 375. The pipe falls partly outside the right edge in portrait.
- The in-app visual and performance checks remain open. Tom reviews the first frame before any further finish work.
