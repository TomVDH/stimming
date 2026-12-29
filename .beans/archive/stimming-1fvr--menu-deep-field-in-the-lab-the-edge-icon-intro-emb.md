---
# stimming-1fvr
title: 'Menu: Deep Field in the Lab, the Edge icon, intro emblem and tile'
status: completed
type: task
priority: normal
tags:
    - toy:deepfield
created_at: 2026-12-07T04:30:26Z
updated_at: 2026-12-14T20:11:45Z
parent: stimming-jld0
---


Tom, 2026-12-06: "pls hadd the depe field icon to the toy and intro etc". A menu change with Tom's yes in his words above. Model: stimming-6ke7 and stimming-84d3.

- [x] shared/menu/icons/deepfield.js from icons/spike/starchart-1/edge.js; its kit import becomes ./kit.js
- [x] all.js: the module, in menu order
- [x] shared/emblems/deepfield.svg: Edge as a one-colour emblem
- [x] toys.json: one entry, every field in order; nl, ipa, tag, accent, stage, tier and slate from Tom
- [x] index.html: the Lab tile, as hunks
- [x] shared/favicons/deepfield.png: the menu icon at rest, 64 px, drawn in the pane
- [x] Tom sees the toy, the intro and the Lab
- [x] Toy doc: identity
- [x] Commit and push

## Notes

- 2026-12-06, Tom's picks: nl Heelal, motto 'Every smudge is a city of suns.', accent bulge gold, stage alpha, tier S, on Slate. Series null until stimming-gy43.
- The gradient ids are dfe-* so they never meet the spike's scd-* ids.
- access.calm is false: the toy reads its own Motion setting and reduced(), not calm(), yet.

- Tom asked for a different intro emblem: "intro embledm can be a bit diff". Of three options he picked A, a bold edge-on galaxy with a hard dust lane.

## Summary of Changes

The Edge icon is the menu icon. The Lab tile, the toys.json entry, the intro emblem (option A) and the favicon stand. The favicon is the tile SVG at rest, drawn on a 64 px canvas in the pane. Tom: "Yes, commit icon".
