---
# stimming-ly8t
title: 'Shared vehicles: the North American intercity train of Montréal'
status: completed
type: task
priority: normal
created_at: 2026-12-28T22:38:02Z
updated_at: 2026-12-28T22:46:31Z
parent: stimming-9y5h
---

Montréal Gare Centrale in Transit hub needs it (its chat, 2026-12-28). Tom's yes, typed there on 2026-12-28: "Good, build trains", to the question "is also your yes to those two models". The rule for the look: real colours, and no operator, maker or line names, numbers or logos.

Published (Wikipedia, read 2026-12-28): a coach is 25.908 m long, 3.201 m wide and 4.268 m high, its floor 1.296 m over the rails, its bogies 18.136 m apart. The locomotive is 21.793 m long, 3.048 m wide and about 4.39 m high, its bogies 12.44 m apart.
Estimates from photos on Wikimedia Commons (looked at only): the doors, the windows, the nose, the colours. The locomotive and the last coach have the same front.

- [x] Kind `corridor` in `TRAINS`: a locomotive, four coaches and a coach with a cab
- [x] The bodies in `corridor.ts`: `corridorLoco`, `corridorCoach`, `corridorCab`
- [x] The Vehicles card shows it
- [x] A test, and the doc lines
- [x] Checked by eye against the photos
- [x] Tell the Montréal chat the kind and the sizes

## Summary of Changes

`corridor.ts`: the locomotive and the last coach share one front, `front()`. The operator's logos and its red leaf are left out. The red lamps of the front show dull red on the leading end too, as all trains here do.

Checked against the photos and on the Vehicles card. Not checked: in Transit hub, which its own chat wires.
