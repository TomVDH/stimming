---
# stimming-ttx7
title: 'Annex: the first scroll down locks on the annex top, not past it'
status: completed
type: bug
created_at: 2026-12-01T06:22:24Z
updated_at: 2026-12-01T06:22:24Z
---

Tom, 2026-11-30: a nasty scroll lock bug on the first transition down. Reproduced on Pin art: the lock caught mid-glide, the heavy scroll kept driving (overflow hidden allows scrollTo), and the page froze at the bottom (886) past the annex top (795).

- [x] heavyscroll drops its glide when the page locks
- [x] lock() rests the page on the annex top
- [x] Checked on Pin art: locked at 795, released there

## Summary of Changes

shared/heavyscroll.js, shared/annex.js.
