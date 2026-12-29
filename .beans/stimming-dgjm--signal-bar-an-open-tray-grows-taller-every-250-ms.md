---
# stimming-dgjm
title: 'Signal bar: an open tray grows taller every 250 ms'
status: completed
type: bug
priority: normal
created_at: 2026-12-28T09:39:31Z
updated_at: 2026-12-28T09:48:48Z
---

Tom, 2026-12-28: 'why does this issue occur where it auto padding betweens so much when opened -- we ahve seen this on other toys'; then 'Yes, fix the tray'.

shared/signal-doors.js reads an open tray's scrollHeight every 250 ms and keeps the tallest value as --v5-h, the tray's least height. The reading is taller than the tray, so the tray grows without end, and space-between turns the spare height into gaps.

- [x] The part: the tray's page button (.sgt-page--next), absolute, hangs 12 px under the tray; scrollHeight counts it
- [x] Fix: shared/signal-doors.js reads offsetHeight, the box's own height
- [x] Check in the pane, Star Chart: the Star tray, the Optics tray and the Star tray again hold 207 px over 6 s; before, the tray grew 12 px each 250 ms
- [x] Tom's look: 2026-12-28, 'Yes, it holds'

## Summary of Changes

shared/signal-doors.js reads an open tray's own height (offsetHeight), not its scrollHeight. The page button that hangs 12 px under the tray no longer raises the tray's least height at each reading.
