---
# stimming-d0mf
title: 'Annex: content waits for the title to land'
status: completed
type: bug
created_at: 2026-12-01T03:47:15Z
updated_at: 2026-12-01T03:47:15Z
---

Tom, 2026-11-30: the annex content showed before the shell had animated in. The entry hid only named parts; the ?lorem article was not one.

- [x] Every part of .ax-col outside the title waits 1.467 s
- [x] Checked in Pins ?lorem

## Summary of Changes

shared/annex.css: one selector covers every part below the title.
