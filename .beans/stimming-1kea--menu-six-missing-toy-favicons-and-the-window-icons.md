---
# stimming-1kea
title: 'Menu: six missing toy favicons and the Window icon''s double id'
status: completed
type: bug
priority: normal
created_at: 2026-11-30T09:58:44Z
updated_at: 2026-11-30T10:00:41Z
---

Tom, 2026-11-30: fix the favicons of Fake Cash, Border Run, Bread Machine (broodsnijder), Tarp wrap, Flare stack and Wafer hunt, and the Window icon.

- [x] Render shared/favicons/<id>.png for fakecash, benelux, broodsnijder, tarpwrap, flarestack, wafer (in-app pane, no Playwright)
- [x] Give window-sun one owner in index.html
- [x] Verify in the in-app pane, commit and push

## Summary of Changes

Six favicons rendered in the in-app pane from the menu tiles (?raw view), 64 px, because tools/favicons.mjs starts Playwright. The Window tile's circle drops its id; the gradient keeps window-sun.

Open: tarpwrap.png shows the icon at 70f5d6b6; render it again after the new Tarp wrap menu icon lands. The Border Run page runs the Train Ride engine with id trainride, so it still shows trainride.png.
