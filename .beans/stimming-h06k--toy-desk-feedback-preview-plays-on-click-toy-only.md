---
# stimming-h06k
title: 'Toy desk: Feedback preview plays on click, toy only'
status: completed
type: task
created_at: 2026-12-01T02:22:33Z
updated_at: 2026-12-01T02:22:33Z
---

Tom, 2026-11-30: the live toy must not load at once (click Play), and the annex does not work there: toy only.

- [x] accesslab/panels/feedback.js: the frame stays blank behind the toy's still and a Play button; Play loads the toy
- [x] shared/stim.js: ?toyonly hides section.about and skips the annex
- [x] Check in the pane

## Summary of Changes

The Feedback tab shows the toy's still with a Play button; Play loads <id>/?toyonly. Checked on Pop field: the frame is about:blank until Play; after Play the page has no annex and no scroll.
