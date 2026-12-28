---
# stimming-hpkz
title: 'Shared vehicles: indicators, stop lamps and more colours on the low-poly cars'
status: in-progress
type: task
priority: normal
created_at: 2026-12-28T03:06:33Z
updated_at: 2026-12-28T03:37:27Z
parent: stimming-9y5h
---

Tom, 2026-12-27, in the car chat: "lets try and get indicator functionality and bake lights pls -- on our low poly vehciles -- also more car colours -- our traffic intersection and robo parking for isntance have not loaded these featurs in -- also any invokation of shared vehicles will spawn my car".

One visual change at a time. Tom judges each one before the next.

- [x] Indicators on the low-poly cars: each copy blinks left, right or both (module, WebGL)
- [x] The Vehicles card has an Indicators control for cars
- [x] Stop lamps on the low-poly cars show by day
- [ ] More car colours: one shared list in the module
- [ ] Tom's car in every use of the module (my reading: the 3 in 10 chance becomes always)
- [ ] Transit hub takes the new features (its chats own transit/)
- [ ] Robot car park takes the new features (WebGPU: its lamps are the toy's own code; ask before an edit in carpark/)

## Indicators (step 1)

The outer end of a wide lamp, or the foot of a tall lamp, shows amber. A lit indicator takes the place of the lamp's own light there. Each car blinks in its own step. Transit hub already passes `signal`, so its cars blink with no change in `transit/`. Seen on the Vehicles card: sedan front and rear, hatchback, small van, pickup, covered pickup, clown truck. Transit hub loads with no shader error. Waits for Tom's look.

## Stop lamps (step 2)

Tom, 2026-12-27: "Yes, stop lamps". With the brakes on, a tail lamp has a least red light that the lamps' strength does not dim, so it shows by day. A stronger red turned orange in the tone map, so the light is a least light and not an added one. The Vehicles card has Stop lamps chips (Off, On) for a car at rest; Play sets the brakes itself. Seen on the card: sedan and small van, with Lamps at 2.4 and at 0, and with the indicators on. Waits for Tom's look.
