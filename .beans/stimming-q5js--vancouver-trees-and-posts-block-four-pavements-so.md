---
# stimming-q5js
title: 'Vancouver: trees and posts block four pavements, so nobody walks past the theatre'
status: todo
type: bug
created_at: 2026-12-27T07:55:41Z
updated_at: 2026-12-27T07:55:41Z
parent: stimming-1j4f
---

Found on 2026-12-27 while the fare gates were built; it was so before them. The walking net in `transit/src/broadway/routes.ts` falls into parts: the pavements south of Broadway (west), at the west end of Broadway, and south along the Drive join nothing. Four of the eight `GATES` in `people.ts` give no way to any place.

Cause, as it looks: the padding of trees and posts closes narrow pavements (`narrow()` in `routes.ts`).

- [ ] Each of the eight gates reaches each stop
- [ ] A test for it
- [ ] Look at the crowd's size: more ways may thin it at the station
