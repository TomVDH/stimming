---
# stimming-0o7d
title: 'Menu: Degauss on the Lab shelf with its icon'
status: in-progress
type: task
priority: normal
tags:
    - toy:degauss
created_at: 2026-12-13T12:00:40Z
updated_at: 2026-12-14T20:08:43Z
parent: stimming-1hgf
---

Tom, 2026-12-13: 'icon and for lab'. A menu change: the live icon module shared/menu/icons/degauss.js, its line in all.js, the Lab tile in index.html (hunks only), and the emblem for the intro.

- [x] Icon module: a small TV, the degauss swirl on hover, a magnet blotch that follows the pointer
- [x] Register in all.js; Lab tile in index.html
- [x] Check in the pane: tile draws and reacts, console clean
- [ ] Favicon and static copy (tools launch a browser: Tom runs them)
- [x] Tom's verdict: 'its good' (2026-12-13)

## Notes

- Drawn direct in the shaded-object style, no spike round: Tom asked for the icon outright.
- The Lab is behind its password, so the icon was checked by mounting it on a test page: it draws at 128 and 64, the degauss ring and wobble play on enter, the stain follows the pointer. No console errors.
- The static copy in shared/menu/icons/static/ needs tools/iconstatic.mjs, which Tom runs.
