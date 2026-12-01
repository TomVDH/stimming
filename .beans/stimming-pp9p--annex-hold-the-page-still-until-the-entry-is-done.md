---
# stimming-pp9p
title: 'Annex: hold the page still until the entry is done'
status: completed
type: bug
created_at: 2026-12-01T03:56:29Z
updated_at: 2026-12-01T03:56:29Z
---

Tom, 2026-11-30: we could scroll past the annex transition while it played. Lock until the annex top and the content in view have entered.

- [x] ax-lock on the root from open(play) to the last in-view wipe
- [x] Safety unlock after 8 s
- [x] Checked in Pins ?lorem

## Summary of Changes

shared/annex.js lock and unlock; shared/annex.css .ax-lock.
