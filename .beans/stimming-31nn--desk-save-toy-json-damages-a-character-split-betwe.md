---
# stimming-31nn
title: 'Desk: Save toy JSON damages a character split between two chunks'
status: completed
type: bug
created_at: 2026-12-23T07:06:12Z
updated_at: 2026-12-23T07:06:12Z
parent: stimming-xqd8
---

`saveInventory` in `tools/build.mjs` joined raw chunks as text. A character such as ’ or é cut between two chunks became damaged in the saved record.

- [x] Read the request as UTF-8 text, as the annex route does
- [x] Look for damaged files: none

## Summary of Changes

One line in `saveInventory`: `req.setEncoding('utf8')`. The handler, fed a record cut inside a character, saves it whole; without the line it does not. The dev server needs a restart.
