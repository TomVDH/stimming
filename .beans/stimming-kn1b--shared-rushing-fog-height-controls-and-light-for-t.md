---
# stimming-kn1b
title: 'Shared rushing fog: height controls, and light for the high fog at the dépanneur'
status: in-progress
type: task
priority: normal
tags:
    - toy:depanneur
created_at: 2026-12-20T08:04:02Z
updated_at: 2026-12-20T08:08:12Z
parent: stimming-sayr
---

Tom, 2026-12-19: "the rushing fog seems height capped atm -- we maty nwed to expand the shared fx to have more height dynamics -- the higher layers of fog seem to be dark and black / gray on this topy --"

## Cause

- The twin has one height value, low: the fog thins by the same amount everywhere, so its top is flat.
- A street lamp lights only the air below it. Above 6 m the fog took the weak city light alone, so it hid lit walls and looked dark.

## Checklist

- [x] Twin: moving tops (swell, swellSize), gust lift (lift), a share that stays aloft (aloft); off by default, Dev rows, card, tests
- [x] Toy: the snow throws the lamps' and the shop's light back up into the fog, with a Light row
- [ ] Seen live in the high views
- [ ] Tom's verdict

## State

- Defaults: low 4, swell 1.2, swell size 18 m, lift 0.3, aloft 0.06, Snow glow 0.4.
- Roof view seen: the high fog is lit. The Opposite and Front street pictures mixed two views (hand-driven test frames): look again live.
- Open: clean pictures of all seven views, frame cost, the full suite, the FX lab card seen live.
