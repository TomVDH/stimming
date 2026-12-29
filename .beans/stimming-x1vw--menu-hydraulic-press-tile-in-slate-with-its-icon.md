---
# stimming-x1vw
title: 'Menu: Hydraulic press tile in Slate, with its icon'
status: in-progress
type: task
priority: normal
tags:
    - toy:press
created_at: 2026-12-07T02:00:43Z
updated_at: 2026-12-14T20:10:29Z
parent: stimming-llnv
---


Tom, 2026-12-06: "Yes, step 8" (step 8 of docs/plans/press.md: the Slate tile on its own bean). A menu change (hard rule 3). Icon A, shaded object, per icons/AGENTS.md.

- [x] shared/menu/icons/press.js and its line in all.js
- [x] The Lab tile in index.html, as hunks
- [x] Check the tile and the icon in the pane
- [ ] Tom runs tools/favicons.mjs for shared/favicons/press.png
- [ ] Tom's verdict on the icon

## Notes

The Lab is behind its password, so the tile was not seen on the menu. Checked: the menu loads all.js with a clean console, and the icon shows at 200, 128 and 64. Hover drives the ram down and folds the can; a lower pointer presses deeper; leave brings the ram home and the clock stops.
