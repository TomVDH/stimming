---
# stimming-jk31
title: 'Help: the controls step no longer blows up the blur'
status: completed
type: bug
priority: normal
created_at: 2026-12-01T04:37:26Z
updated_at: 2026-12-01T04:37:26Z
---

Tom, 2026-11-30: the second help step blew up the blur. The glass took the sheet's height once, mid-change (358 px for a 142 px sheet on Galaxy).

- [x] A ResizeObserver keeps the glass fitted to the open sheet
- [x] Checked on Galaxy: glass 264 then 316, both matching the sheet
- [ ] Later (Tom): the control descriptions are too wordy; tighter rows

## Summary of Changes

shared/signal.js land(): fitGlass with a ResizeObserver while a sheet is open.
