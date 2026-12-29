---
# stimming-pd6i
title: 'Pencil sharpener: a keyboard turn'
status: completed
type: task
priority: normal
tags:
    - toy:sharpener
created_at: 2026-12-24T09:20:11Z
updated_at: 2026-12-24T09:24:19Z
---

The drag is the only way to turn the pencil. Tom picked this step on 2026-12-24: hold a key to turn at an even speed.

- [x] Hold the left or right arrow: the pencil turns at one turn a second, eased in and out
- [x] A How to play row and the stage label name the keys
- [x] A test: a held key makes one whole curl and never breaks it
- [x] Toy doc
- [x] Tom looks (2026-12-24: "Feels right")

## Notes, 2026-12-24

In-app pane, synthetic key events: a held right arrow made a whole 28 cm curl and a new pencil came; a held left arrow cut too. Not run: a real held key, and focus on a bar control. `toys.json` (`a11y`, `access`) is not changed.

## Summary of Changes

A held left or right arrow key turns the pencil at one turn a second, eased in and out (`sharpener/src/turn.ts`, `keySpeed` in `curl.ts`). How to play and the stage label name the keys. Two new tests.
