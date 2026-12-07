---
# stimming-qprp
title: 'Menu: Pencil sharpener tile in Slate, with its icon'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T03:24:06Z
updated_at: 2026-12-07T03:27:36Z
parent: stimming-nbhr
---

Tom, 2026-12-06: "Yes, add the tile". A menu change (hard rule 3). Icon A, shaded object, per icons/AGENTS.md.

- [x] shared/menu/icons/sharpener.js and its line in all.js
- [x] The Lab tile in index.html, as hunks
- [x] Check the tile and the icon in the pane
- [ ] Tom runs tools/favicons.mjs for shared/favicons/sharpener.png
- [x] Tom's verdict on the icon: "Keep it" (2026-12-06)

## Notes

The icon was checked at 320, 128 and 64: hover turns the pencil and grows a new curl; leave restores it and the clock stops. The tile was not seen on the menu: the Lab has a password, and the Python server dropped connections on the full icon load.
