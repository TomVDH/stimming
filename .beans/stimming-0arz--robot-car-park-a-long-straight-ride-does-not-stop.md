---
# stimming-0arz
title: 'Robot car park: a long straight ride does not stop at each floor'
status: completed
type: bug
tags:
    - toy:carpark
created_at: 2026-12-23T21:11:47Z
updated_at: 2026-12-23T21:11:47Z
parent: stimming-i9j0
---

Tom, 2026-12-23: "also when the lift is in progress -it pauses at every notch -- if it is to travel more than 2 notches in a straight line -- smoothen it"

- [x] The planner joins moves of one pallet along one line
- [x] A long ride starts and stops softly and keeps one speed between
- [x] Tests; checked on the page; docs

## Summary of Changes

- `join` in `src/tower.ts` makes one move of a pallet's moves along one line.
- The planner adds a cost for a stop on a straight way. The test finds none for the chosen car.
- A long ride keeps the top speed of a one-slot move: 5 floors take 8 s, not 12 s.
