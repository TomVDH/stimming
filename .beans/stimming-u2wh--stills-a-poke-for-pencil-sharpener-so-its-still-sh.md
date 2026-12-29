---
# stimming-u2wh
title: 'Stills: a poke for Pencil sharpener, so its still shows a curl'
status: completed
type: task
priority: normal
created_at: 2026-12-24T09:36:00Z
updated_at: 2026-12-24T09:44:49Z
---

Tom, 2026-12-24: 'Tool still with a curl'. The tool's still showed no curl: tools/capture.mjs had no entry for the toy.

- [x] POKES: hold the right arrow key 6.5 s; SETUP: hide the length text
- [x] Tom runs tools/stills.mjs sharpener; the still shows a curl
- [x] Commit the still with the tool change

## Summary of Changes

`tools/capture.mjs` has a `sharpener` poke (right arrow held 6.5 s) and setup (length text hidden). Tom ran `tools/stills.mjs sharpener`; the still shows the desk and a curl in hand (24.9 KB). It replaces the pane crop of stimming-bd23.
