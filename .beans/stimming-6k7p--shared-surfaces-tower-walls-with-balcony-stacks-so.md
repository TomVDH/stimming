---
# stimming-6k7p
title: 'Shared Surfaces: tower walls with balcony stacks, so towers can have real bands'
status: completed
type: task
priority: normal
tags:
    - shaderbench
    - toy:eastvan
created_at: 2026-12-27T21:30:59Z
updated_at: 2026-12-27T21:48:30Z
parent: stimming-fyt4
---

Tom, 2026-12-27: "I think our distant buildings need to be LoD (megacity, albedo etc) and need to have more realistic rows on buildings etc -- probs good to actually look at vancouver buildings -- some have the veritcal concrete parts where no windwos are at"

Seen in photos of downtown Vancouver (Wikimedia Commons, looked at only, nothing copied): glass walls between upright concrete shafts, balconies in stacks, a white slab edge at each floor, beige concrete grids of square windows, long window rows between pale concrete rows, plain ends without windows.

- [x] `towerWall` takes `balcony`, so a host says which bands hold balconies; slab edges and rails keep their mean far away
- [x] `build.py` splits each tower wall into bands: shafts, glass, balconies, by kind of tower. A band thinner than a pixel is left out
- [x] Two new kinds: window rows, and plain shafts

## Summary of Changes

`towerWall` takes `balcony`; slab edges and rails fade to their mean instead of sparkling. East Van uses it for bands of shafts, glass, balconies, square windows and window rows.
