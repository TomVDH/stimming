---
# stimming-h06k
title: 'Toy desk: Feedback preview plays on click, toy only'
status: completed
type: task
priority: normal
created_at: 2026-12-01T02:22:33Z
updated_at: 2026-12-01T02:23:38Z
---

Tom, 2026-11-30: the live toy must not load at once (click Play), and the annex does not work there: toy only.

- [x] accesslab/panels/feedback.js: the frame stays blank behind the toy's still and a Play button; Play loads the toy
- [x] shared/stim.js: ?toyonly hides section.about and skips the annex
- [x] Check in the pane

## Summary of Changes

The Feedback tab shows the toy's still with a Play button; Play loads <id>/?toyonly. Checked on Pop field: the frame is about:blank until Play; after Play the page has no annex and no scroll.

2026-11-30: Tom: "use the same resume feature we have on the actual user facing one". The Play cover is now the live site's Resume veil (shared/annex.css .ax-veil): the still under a 14 px blur, a slab caps label with a dark stroke, a white box on hover. Checked on Pop field: Play loads the toy; a step to Fidget board covers it again.
