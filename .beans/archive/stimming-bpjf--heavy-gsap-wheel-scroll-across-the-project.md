---
# stimming-bpjf
title: Heavy GSAP wheel scroll across the project
status: completed
type: feature
created_at: 2026-12-01T04:03:45Z
updated_at: 2026-12-01T04:03:45Z
---

Tom, 2026-11-30: slower, heavier GSAP scroll across the whole project.

- [x] shared/heavyscroll.js: wheel eases the scroller under the pointer (page or panel), 1.2 s power3.out
- [x] Loaded by stim.js (every toy page) and by the menu
- [x] Keys, scrollbar, touch, reduced motion, ax-lock and toys that take the wheel keep their own way
- [x] Checked: menu grid eases; a page that cannot scroll is never blocked
- [x] Credits (script-src none) and Solar loop (a redirect) stay as they are

## Summary of Changes

New shared module, one import in stim.js, one script tag in index.html, DESIGN.md line.
