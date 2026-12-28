---
# stimming-9ss4
title: 'Shared vehicles: the driverless light train of Montréal'
status: completed
type: task
priority: normal
created_at: 2026-12-28T22:23:50Z
updated_at: 2026-12-28T22:46:31Z
parent: stimming-9y5h
---

Montréal Gare Centrale in Transit hub needs it (its chat, 2026-12-28). Tom's yes, typed there on 2026-12-28: "Good, build trains", to the question "is also your yes to those two models". The rule for the look: real colours, and no operator, maker or line names, numbers or logos.

Published (Wikipedia, read 2026-12-28): 19.05 m a car with its couplers, 2.94 m wide, 3.9 m high without the pantograph, 3 doors a side, wheels of 0.84 m, bogies 12.61 m apart, 1,500 V overhead.
Estimates from photos on Wikimedia Commons (looked at only): the doors, the windows, the floor, the nose, the colours.

- [x] Kind `lightTrain` in `TRAINS`: two cars, the second turned round
- [x] The bodies in `lighttrain.ts`: only one car of a pair has a pantograph
- [x] The Vehicles card shows it
- [x] A test, and the doc lines
- [x] Checked by eye against the photos
- [x] Tell the Montréal chat the kind, the sizes and the wire height

## Summary of Changes

`lighttrain.ts`: `lightCab` has the pantograph, `lightMate` has none. The front is drawn from photos: a black mask with three windows in a green frame, seven bars of light on each side, two white wedges over ribbed buffers. `hull.ts` gives `spot`, the point on a nose, to such fronts. The red lamps are a guess: no photo shows the rear of a train on the move.

Checked against the photos and on the Vehicles card. Not checked: in Transit hub, which its own chat wires.
