---
# stimming-1g4n
title: 'Menu: Boomerang tile in Slate, with its icon'
status: completed
type: task
priority: normal
tags:
    - toy:boomerang
created_at: 2026-12-07T00:26:19Z
updated_at: 2026-12-24T09:06:05Z
parent: stimming-0u78
---

Tom, 2026-12-06: "Add the tile". A menu change (hard rule 3). Icon A, shaded object, per icons/AGENTS.md.

- [x] shared/menu/icons/boomerang.js and its line in all.js
- [x] The Lab tile in index.html, as hunks
- [x] Check the tile and the icon in the pane
- [x] Tom runs tools/favicons.mjs for shared/favicons/boomerang.png
- [x] Tom's verdict on the icon: 'Icon is good' (2026-12-06)

## Notes
The Lab is behind its password, so the tile was not seen on the menu. Checked: the tile is in the Lab list of index.html, and mountIcon() draws the icon at three sizes with a clean console.

## Summary of Changes

The Slate tile and the icon are in the menu; Tom's verdict: 'Icon is good'. The favicon came with commit 8063529e4 (stimming-s4ra).
