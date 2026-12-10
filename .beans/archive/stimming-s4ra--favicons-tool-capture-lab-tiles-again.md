---
# stimming-s4ra
title: 'Favicons tool: capture Lab tiles again'
status: completed
type: task
priority: normal
created_at: 2026-12-07T04:03:08Z
updated_at: 2026-12-07T04:10:38Z
---

tools/favicons.mjs opens index.html?raw and keeps only visible tiles. The Lab section is display: none outside data-view=lab, so Lab and Slate toys get no favicon (89 of 181 tiles; scramble gave 0).

- [x] Show .lab in the tool's injected style before it lists tiles
- [x] Fix the comment on the ?raw line
- [x] Check docs/menu.md Favicon section (still true; no change)
- [x] Hand Tom the command for Lab toys that lack a PNG
- [x] Commit the PNGs Tom makes

## Lab toys without a PNG (2026-12-06)

doner boomerang pottery press lathe sharpener tiltmaze sorter beiaard albedo koterij

## Summary of Changes

The tool shows the Lab before it lists tiles. Tom ran it for the eight Lab toys that lacked a favicon: doner, boomerang, pottery, press, lathe, sharpener, tiltmaze, sorter.

Tom ran it again on 2026-12-06 for the three plain Lab toys: beiaard, albedo, koterij.
