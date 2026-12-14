---
# stimming-fed3
title: 'Toy bench: Next keeps the running list; saving to files is a second button'
status: completed
type: task
priority: normal
created_at: 2026-12-14T00:31:10Z
updated_at: 2026-12-14T00:32:41Z
---

Tom, 2026-12-13: Submit and next must not save and download each toy. Next keeps the draft in the running list and opens the next toy. A secondary button saves every draft at once.

- [x] Next toy: no save, no download; the draft stays and counts in the sitting
- [x] Save drafts button: writes every draft (dev server, then folder pick, then downloads)
- [x] Status and count lines match

## Summary of Changes

Next toy keeps the draft (it already autosaves) and opens the next toy, with no save or download. A second button, Save N drafts to files, writes every draft in one pass: the dev server first, then one folder pick, then downloads. docs/plans/toybench.md names both buttons.
