---
# stimming-7y05
title: 'Emmerich Simulator: port Havoc into Slate'
status: scrapped
type: feature
tags:
    - toy:emmerich
created_at: 2026-12-24T23:57:35Z
updated_at: 2026-12-24T23:57:35Z
---

Tom, 2026-12-24: "Let's allow ourselves the three seas still -- well choose later -- this will have to be ported in as a new slate toy called "Emmerich Simulator"", then "ctn".
Source: TomVDH/havoc, branch `claude/project-thread-uywa76`, commit `e62d882`. Havoc stays as the reference.

## Part 1: the port, with no change in look

- [x] Move the game modules and the tray pictures to `emmerich/`
- [x] Use the real shared shell in place of the copied one
- [x] `src/main.ts` entry, page, tsconfig, `toys.json` entry in Slate
- [x] Keep the toy off the public site
- [x] Keep all three seas: Classic, New Lite, New
- [x] Move the tests that cover the game
- [x] Compare each sea with Havoc, with a clean console
- [x] Toy doc

## Part 2: strict types, one folder at a time

- [ ] geom, engine, sim
- [ ] ui, view
- [ ] view/aqua, after Tom picks the seas

## Open for Tom

- [ ] Pick the seas to keep
- [ ] Menu icon, Dutch name

Replaced by `stimming-emmr`: the same port, in strict TypeScript.
