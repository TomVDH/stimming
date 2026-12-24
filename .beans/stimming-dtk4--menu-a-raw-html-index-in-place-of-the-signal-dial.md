---
# stimming-dtk4
title: 'Menu: a raw HTML index in place of the Signal Dial, for now'
status: completed
type: task
priority: normal
created_at: 2026-12-24T01:20:36Z
updated_at: 2026-12-24T01:26:22Z
---

Tom, 2026-12-23: 'let's take off the main stimming page in favour of a raw html index of the toys for now'. He chose: a new bare page; the 98 main-shelf toys only.

- [x] Park the menu, unchanged, as menu.html (not published)
- [x] tools/rawindex.mjs writes index.html from toys.json
- [x] Repoint the tools and tests that read the menu
- [x] Docs: AGENTS.md, docs/menu.md, query flags
- [x] Check in the pane, push, check the live site

## Summary of Changes

The menu moved, unchanged, to menu.html; the Pages build does not publish it. tools/rawindex.mjs writes index.html: a plain list of the 98 main-shelf toys, with no script and no style. The Pages workflow runs the tool after the build. ogtags, capture, favicons, query-flags and two tests read menu.html. To bring the menu back: move menu.html to index.html and take the raw index step out of the workflow.
