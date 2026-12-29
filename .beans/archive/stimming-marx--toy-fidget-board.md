---
# stimming-marx
title: 'Toy: Fidget board'
status: completed
type: epic
priority: normal
tags:
    - toy:fidget
created_at: 2026-11-03T09:55:39Z
updated_at: 2026-12-14T20:09:02Z
parent: stimming-ft0e
---


Toy `fidget/`, steered by its own session ("Toy: Fidget board"). Child beans hold its open work; the toy session creates them. Review notes: `.playwright-mcp/toy-review.md`.

## Status 2026-11-03

Tom approves the five-control board (7c43149), pending control bar changes.
Sign-off (`data-done`) waits until the bar changes land.

## Bar v2 map (2026-11-09)

| v1 control | v2 slot | Why |
|---|---|---|
| Header (mark, back, sound) | Top left back block and name; top right sound | The shell builds them |
| Shuffle chip | Bottom left, `shuffle` action, key S | Shared verb |
| Reset chip | Bottom left, `reset` action, key R | No Clear, so Reset stays on stage |
| How-to list (4 lines) | Key strip: click, drag, drag fast, tab | Four entries |
| (none) | No Settings | No toy rows; the SVG board has no quality cost |

Visible controls: two of five. The board pads its top and bottom rows clear of the corner chips.
Diegetic check: Shuffle and Reset act on the whole board; proposal goes to Tom with a still.

## Diegetic Shuffle (2026-11-09, Tom: yes)

A short press on the stick's nub, with no push, shuffles the board. The wave runs outward from the stick.
The Shuffle chip leaves the bar. S stays as its key; Space on the focused stick also shuffles. Reset stays a chip (R).
Key strip: click flip and press, drag turn slide flick, click stick shuffle, S shuffle.

## Summary of Changes

Closed in the 2026-12-05 bean audit: a holder epic with no open child.
