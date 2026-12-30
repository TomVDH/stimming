---
# stimming-f1uu
title: 'Diorama kit: one call wires the light, weather and loop of a place'
status: todo
type: task
tags:
    - toy:transit
created_at: 2026-12-28T01:15:49Z
updated_at: 2026-12-28T01:15:49Z
parent: stimming-vjj3
---

Step 3. Tom, 2026-12-27: "we need to clean up the genreal use of our shared render cards here and make it really clean".

## Today (read from the code)

- Each place wires the same eleven kit parts by hand in its `scene/light.ts`, `time.ts`, `film.ts` and `main.ts`: about 70 lines, four times over, and a fifth place is coming.
- Rules for one place hide in those copies, such as the sizes of the probes' room.

## Proposal

- [ ] `shared/diorama/`: one call that takes a place's sizes and gives the whole light, the weather, the loop and the start
- [ ] Each place keeps only its own numbers and its own things that move
- [ ] The picture stays the same in every place: compared before and after
- [ ] Preload links in `index.html` match what a place really loads
