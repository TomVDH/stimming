---
# stimming-l6t2
title: 'The Drive: shadows of people and vehicles in the light of the street lamps'
status: draft
type: task
created_at: 2026-12-28T22:31:01Z
updated_at: 2026-12-28T22:31:01Z
parent: stimming-swwu
---

The kit's lamp shadows (`shared/diorama/lampshade.ts`, `lampmap.ts`) keep flat tables over the whole block. On the Drive the table of the people would be 19,088 cells wide, and a graphics card takes 16,384. It would also send about 3 MB to the card for each picture.

Proposal: the tables cover a window of about 200 m that follows the view, as the shadow map does (`WORLD.follow`). This changes the shared kit, so it needs Tom's yes and the agreement of the Transit hub chat.
