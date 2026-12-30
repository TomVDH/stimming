---
# stimming-q5js
title: 'Vancouver: trees and posts block four pavements, so nobody walks past the theatre'
status: completed
type: bug
priority: normal
tags:
    - toy:transit
created_at: 2026-12-27T07:55:41Z
updated_at: 2026-12-27T08:30:06Z
parent: stimming-1j4f
---

Found on 2026-12-27 while the fare gates were built; it was so before them. The walking net in `transit/src/broadway/routes.ts` falls into parts: the pavements south of Broadway (west), at the west end of Broadway, and south along the Drive join nothing. Four of the eight `GATES` in `people.ts` give no way to any place.

Cause, as it looks: the padding of trees and posts closes narrow pavements (`narrow()` in `routes.ts`).

- [x] Each of the eight gates reaches each stop
- [x] A test for it
- [x] Look at the crowd's size: more ways may thin it at the station. The number of people did not change; more of them are on the south side now

## Summary of Changes

Not the trees and the posts. A sliver of a triangle, from cutting building 1 into pieces, has sides that never meet, so with its padding it was a wall across the whole block. Sharp corners of other pieces reached metres out over the pavement in the same way. `pieces()` drops slivers now, and `solid()` gives a sharp corner a blunt end (`routes.ts`). All eight places where people come in lead everywhere, and people walk past the theatre.
