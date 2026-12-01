---
# stimming-t3e1
title: Shared header and footer for pages that are not toys
status: completed
type: feature
created_at: 2026-12-01T04:16:40Z
updated_at: 2026-12-01T04:16:40Z
---

Tom, 2026-11-30: a header and footer that go on other pages: Attributions, a future About. Footer based on the dial's, straight glow; an actual header; built as a script, the page allowing its own scripts.

- [x] shared/pagechrome.js and .css: wordmark header with the page's name held; the dial's own footer
- [x] shared/mark.js: the wordmark letters, free of stim.js's CDN imports
- [x] shared/wayback.js: the toy pages' way back, one copy, used by signal.js
- [x] Credits: script-src self, data-page, old back link gone
- [x] Checked on Credits (header, gutters, footer, chip) and Pop field (way back)

## Summary of Changes

New shared modules; signal.js uses wayBack; stim.js re-exports markLetters from mark.js; DESIGN.md line.
