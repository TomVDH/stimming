---
# stimming-vrqf
title: 'Shared cursor: the drawn cursor shows over popovers and modals'
status: completed
type: bug
priority: normal
created_at: 2026-12-28T03:03:44Z
updated_at: 2026-12-28T03:10:45Z
---

Tom, 2026-12-27: 'issues with our menu and our custom cursor not working'. On the Shader bench and the toy desk, the drawn cursor vanishes over the picker and the More menu.

Cause: a popover draws in the browser's top layer, over any z-index. The drawn cursor is a fixed element in the page, so it draws under the menu, and the system cursor is off.

- [x] The cursor joins the top layer and returns to its top after each new popover or modal
- [x] Check in the pane: Shader bench picker and More
- [x] Tests, commit, push

## Summary of Changes

shared/cursor.js: the cursor element is a manual popover, so it draws in the top layer. A capture listener for toggle puts it back on top after each new popover or modal. With no popover support it stays in the page as before.
Seen in the pane on the Shader bench: the cursor draws over the picker and over More.
DESIGN.md has the line. Tests: 2 fail, both from other work (docs/query-flags.md, the ferry).
