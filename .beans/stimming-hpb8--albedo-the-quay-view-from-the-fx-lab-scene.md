---
# stimming-hpb8
title: 'Albedo: the quay view, from the FX lab scene'
status: completed
type: task
priority: normal
tags:
    - toy:albedo
created_at: 2026-12-20T08:00:11Z
updated_at: 2026-12-20T12:54:56Z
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
- [x] Runs at day, 17:10 and night; weather, ocean, clouds, mirror, rain, 24 h slider kept
- [x] Reduced motion, idle page, Standard quality, phone frame
- [x] docs/toys/albedo.md
- [x] Tom's yes (2026-12-20: 'Yes, approved')

## Findings (2026-12-20)

- Route A recommended: B has no WebGPU half for the sea, the foam, the spray or the cloud deck.
- The toy's sun at 17:10 stands 129 degrees left, behind the camera; the lab scene's stands 41 degrees left. The approved light needs the lab's turn.
- Tom approved the build. Show the first running picture before refinements.

## First look

- The worktree serves `http://localhost:8012/albedo/?dev`. Press V to switch between Quay and Skyline.
- Both views use the toy's WebGL renderer and weather. Quay opens at 17:10. The first pass uses standard Three.js materials for the terrace.
- The camera and scene checks used Three.js in Node with a stand-in renderer. They covered both views, day and night, shadow updates, the lamp and the sun's bearing. The lamp stays in frame at 1280 × 800, 375 × 812 and 812 × 375. The pipe falls partly outside the right edge in portrait.
- The in-app visual checks are done (see below). Speed is not measured: it needs a slot from Tom.

## Four faults fixed (Tom, 2026-12-20: 'Yes, fix them')

- Steel: a small sky map replaces the two-colour fill, so the rail and the lamp post reflect the sky.
- Shade: the sky map is 45% grey in clear weather, more under cloud. The shaded deck is no longer cobalt.
- Stripes: the shadow offset now clears the filter's width. The terrace map lies along the rail, with the soft filter.
- Pavers: the shader draws the joints on one slab. The 156 separate tiles are gone.

## Checks (2026-12-20)

- Browser pane: 12:00, 17:10, 19:00, 22:00, storm at 0.9, fog at 0.6, Skyline at 14:39, 375 x 812, 812 x 375, Standard and High. Console clean.
- Asleep after a minute: 0 frame requests in 5 s. Reduced motion (forced in the page): 0 at rest, 1 for each change.
- Type check with Railgun's settings: 0 errors in albedo/src. Albedo has no tsconfig, so `npm run check` skips it.
- Tests: 3 fail, none in a file this branch changes: devwires (glow.neon), gobo (leaf tree), query-flags (line endings).

## Found, not changed

- Reduced motion draws one frame for each change, but the clouds blend in over many. After a time change they keep the old light. The toy did this before the quay view.
- In portrait the paving fills the lower 40% of the frame.

## Summary of Changes

Albedo opens on the quay terrace at 17:10, with Skyline second. Commits a7690122a and 3dde2f41b on claude/albedo-quay-view-0af5f6; not pushed or merged. Speed is not measured.

## Handover (2026-12-20)

**Done.** The quay view, its four fixes and Tom's yes. Commits a7690122a (built by Codex), 3dde2f41b and 7dd897547, on `claude/albedo-quay-view-0af5f6`. No edit in `albedo/` is uncommitted.

**Uncommitted, left alone.** `shared/menu/controls.js` and `shared/slowtv.js`: the dev build added inline source maps. Never commit them.

**Not done.**
- Not pushed or merged. The branch also carries the FX lab scenes work it was cut from. To ship the toy alone, take the three commits. On 2026-12-20 `main` had no new change in `albedo/`.
- Speed is not measured. It needs a slot from Tom.
- Reduced motion: the clouds keep their old light after a time change. `redraw()` draws one frame and the deck blends over many. A likely fix is `deck.reset()` in the Time of day handler; not tried. Tom, 2026-12-20: 'Leave it'.
- Portrait phone: the paving fills about the lower 40% of the frame and the pipe is cut off. Not yet decided.
- Lab parts that wait for Tom's yes: the concrete material (`stimming-qmbl`), the new sky, the lab clouds (WebGPU only).

**To go on.** Read `docs/toys/albedo.md`, then `albedo/src/quay.ts` and `terrace.ts`. Run the dev server in this worktree and open `/albedo/?dev&qa`. Wait about 25 s for the intro. `__stimUI.setting('tod').set(17.17, true)` sets the hour.
