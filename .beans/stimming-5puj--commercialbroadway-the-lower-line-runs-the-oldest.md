---
# stimming-5puj
title: 'Commercial–Broadway: the lower line runs the oldest metro trains'
status: completed
type: task
priority: normal
tags:
    - toy:transit
created_at: 2026-12-28T03:55:08Z
updated_at: 2026-12-28T04:15:34Z
parent: stimming-1j4f
---

Tom, 2026-12-27: "also the millenium line runs mark 1 skytrains -- have to model those too"

- [x] shared/vehicles: a body for the first metro car (1985), after photographs, no operator name, number or logo; with its Shader bench card
- [x] transit/src/broadway: the two lower tracks run these cars at their true length, with the doors, the stops and the people right

## The shared body (step 1)

`shared/vehicles/firstmetro.ts`: one body, `firstMetroCar`. Kind `firstMetro`: two pairs, back to back, 50.8 m.
A car: body 12.3 m, gap 0.4 m, so 12.7 m with its couplers (published). Doors at 0.5 and -3.1 from the middle, 1.3 m wide. Bogies at 3.8 and -3.8. Floor 0.8 m.
Estimates: the width (2.5 m), the height (3.12 m), the doors, the bogies and the floor.
It shows on the Vehicles card as 'Driverless metro of 1985, four cars'. One paint: white, with a blue and a yellow stroke.

## Summary of Changes

The two lower tracks run `firstMetro`: four cars, 50.8 m. Each track has its own `fleet` in `transit/src/broadway/trains.ts`, so the stop, the doors, the riders and the tests follow the kind of train.
