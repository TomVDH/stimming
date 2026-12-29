---
# stimming-i40v
title: 'Gas giant dive: main shelf, alpha, rare on the Clock'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-11-30T22:06:16Z
updated_at: 2026-12-14T20:06:51Z
---


Tom, 2026-11-30: "gas giant dive is now alpha and will go to the main shelf with low chance of spawning".

- [x] toys.json: number 93, stage alpha, version 1.5, out of the Lab and the Slate, rare: true
- [x] Menu: the tile moves from the Lab section to the main shelf
- [x] Clock: a rare toy is dealt with a low chance (shared/menu/dial.js)
- [x] Docs: docs/menu.md, docs/toys/gasgiant.md, README
- [x] Check in the pane

## Summary of Changes

Gas giant dive is number 93 on the main shelf, alpha, toy version 1.5, out of the Lab and the Slate. toys.json "rare": true; shared/menu/dial.js deals a rare toy one time in five when its turn comes, else it sits out that line. A simulation of 50,000 deals gives 0.20 times the normal rate. Checked in the pane: the tile sits after Tablecloth yank on the main shelf; the Clock deals twelve with no errors. Not done: a share card and og tags (the card tool runs Playwright).
