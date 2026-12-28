---
# stimming-ll4c
title: 'Shader bench: the page''s styles and script move out of index.html'
status: completed
type: task
priority: normal
created_at: 2026-12-28T08:16:55Z
updated_at: 2026-12-28T08:23:05Z
parent: stimming-sluc
---

Tom, 2026-12-27: 'Index file size', then 'Go on'. shaderbench/index.html holds 1,460 lines: about 335 of styles and 990 of script, inline. No change in look or behaviour.

- [x] Styles to shaderbench/page.css
- [x] Page script to shaderbench/page.js
- [x] Tests and docs that read the file
- [x] Check in the pane, tests
- [x] Commit, push

## Summary of Changes

shaderbench/index.html: 1,460 lines to 136 (the head, the import map, the small at-home script and the markup). The styles are in shaderbench/page.css, the script in shaderbench/page.js, both word for word. Two tests read the new files; shaderbench/AGENTS.md names them.

Checked in the pane: the home and the Film card draw as before. Tests: 2 fail, both known and from other work.

Not done: no code is removed or reordered. page.js is 991 lines in one file, and it still holds the old Check view.
