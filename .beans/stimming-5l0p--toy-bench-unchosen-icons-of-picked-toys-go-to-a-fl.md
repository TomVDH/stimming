---
# stimming-5l0p
title: 'Toy bench: unchosen icons of picked toys go to a flat archive'
status: completed
type: task
created_at: 2026-12-13T06:55:36Z
updated_at: 2026-12-13T06:55:36Z
parent: stimming-0cau
---

Tom, 2026-12-12: "All currently unchosen icons will be put into a flat list into the archive, they retain their names for identification though". Scope (Tom): picked toys only; the 33 toys with no pick keep their rounds.

- [x] icons/archive/unchosen.json: one flat list of every unchosen icon of a picked toy, with its name
- [x] icons/archive/index.html: the flat list, each tile live, loaded as it nears view
- [x] Icon tab: a picked toy shows Now (Current and the pick) and a link to its archived icons
- [x] Docs: icons/AGENTS.md, accesslab/AGENTS.md
- [x] Check in the browser pane; commit and push

## Summary of Changes

- `tools/iconarchive.mjs` writes `icons/archive/unchosen.json`: 560 icons of 70 picked toys (round options, earlier menu tiles, first lab directions), each with its name.
- A pick with no spike sits in the newest round, as on the Icon tab (Chladni, Pendulum, Domino and three more).
- Star Chart stays out: its spike page has no cards.
- `icons/archive/index.html`: the flat list, live tiles loaded as they near view, a filter, `?toy=<id>`.
- Icon tab: a picked toy shows Now, its pick and a link to its archived icons.
