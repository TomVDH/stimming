---
# stimming-a6b7
title: 'Menu: Pottery wheel tile in Slate, with its icon'
status: in-progress
type: task
priority: normal
tags:
    - toy:pottery
created_at: 2026-12-07T01:52:20Z
updated_at: 2026-12-14T20:09:36Z
parent: stimming-ouvo
---


Tom, 2026-12-06: "Good, do step 8" (step 8 of docs/plans/pottery.md: the Slate tile on its own bean). A menu change (hard rule 3). Icon A, shaded object, per icons/AGENTS.md.

- [x] shared/menu/icons/pottery.js and its line in all.js
- [x] The Lab tile in index.html, as hunks
- [x] Check the tile and the icon in the pane
- [ ] Tom runs tools/favicons.mjs for shared/favicons/pottery.png
- [x] Tom's verdict on the icon: 'Icon is good' (2026-12-06)

## Notes

The Lab is behind its password, so the tile was not seen on the menu. Checked: the tile is in the Lab list of index.html, icons-menu.js draws it with a clean console, and the icon shows at 256, 128 and 64, pulls taller on hover, swings its rim toward the pointer side, and comes to rest.
