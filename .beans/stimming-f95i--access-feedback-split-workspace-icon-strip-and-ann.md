---
# stimming-f95i
title: 'Access: Feedback split workspace, icon strip and annex Markdown parser'
status: completed
type: task
priority: normal
created_at: 2026-12-02T05:04:11Z
updated_at: 2026-12-05T20:15:00Z
---

Reorganize the Feedback desk into a side-by-side workspace on wide screens with a sticky live toy and compact expandable icon strip on the left, spacious Verdict/Notes/Copy/Annex editing on the right, and a dependency-free Annex Markdown parser targeting annex.json body blocks.

- [x] Build zero-dependency Annex Markdown parser and renderer in accesslab/annex-md.js
- [x] Add unit tests in tests/annex-md.test.mjs covering parsing, round-trip, legacy annex.json and XSS escaping
- [x] Reorganize accesslab/panels/feedback.js into side-by-side workspace with compact expandable icon strip, spacious notes/inputs and Annex Markdown editor + live preview
- [x] Run npm test, npm run check, and syntax checks
- [ ] Verify in-app browser layout and interactions with Tom

- [x] Calm low-glare Light UI, zero-jump in-place form state updates, Accessibility markers and note, and Desktop/Phone/Square stage ratio flipper
- [x] Remove orphaned `#splitLayout` toolbar button after stacked full-width stage + Pin stage replaced it

## Summary of Changes

Closed in the 2026-12-05 bean audit: the work is on main (6879279 and four more). Any open live check moved to stimming-yg2v.
