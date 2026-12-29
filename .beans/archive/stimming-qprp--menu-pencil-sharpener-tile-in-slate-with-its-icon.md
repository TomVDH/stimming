---
# stimming-qprp
title: 'Menu: Pencil sharpener tile in Slate, with its icon'
status: completed
type: task
priority: normal
tags:
    - toy:sharpener
created_at: 2026-12-07T03:24:06Z
updated_at: 2026-12-14T20:12:47Z
parent: stimming-nbhr
---


Tom, 2026-12-06: "Yes, add the tile". A menu change (hard rule 3). Icon A, shaded object, per icons/AGENTS.md.

- [x] shared/menu/icons/sharpener.js and its line in all.js
- [x] The Lab tile in index.html, as hunks
- [x] Check the tile and the icon in the pane
- [x] Tom runs tools/favicons.mjs for shared/favicons/sharpener.png (8063529e)
- [x] Tom's verdict on the icon: "Keep it" (2026-12-06)

## Notes

The icon was checked at 320, 128 and 64: hover turns the pencil and grows a new curl; leave restores it and the clock stops. The tile was not seen on the menu: the Lab has a password, and the Python server dropped connections on the full icon load.

## Summary of Changes

Pencil sharpener has its Slate tile, its menu icon (shared/menu/icons/sharpener.js) and its favicon. Tom keeps the icon.
