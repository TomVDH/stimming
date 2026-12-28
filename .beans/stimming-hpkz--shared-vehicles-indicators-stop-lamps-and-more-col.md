---
# stimming-hpkz
title: 'Shared vehicles: indicators, stop lamps and more colours on the low-poly cars'
status: in-progress
type: task
priority: normal
created_at: 2026-12-28T03:06:33Z
updated_at: 2026-12-28T04:34:28Z
parent: stimming-9y5h
---

Tom, 2026-12-27, in the car chat: "lets try and get indicator functionality and bake lights pls -- on our low poly vehciles -- also more car colours -- our traffic intersection and robo parking for isntance have not loaded these featurs in -- also any invokation of shared vehicles will spawn my car".

One visual change at a time. Tom judges each one before the next.

- [x] Indicators on the low-poly cars: each copy blinks left, right or both (module, WebGL)
- [x] The Vehicles card has an Indicators control for cars
- [x] Stop lamps on the low-poly cars show by day
- [x] More car colours: one shared list in the module
- [x] Tom's car shows on every page that uses the cars, once: RARE.odds is 1. Tom, 2026-12-27: "lets make my car shopw up 1x always vs 3 / 10" (first he said "Keep 3 in 10").
- [ ] Transit hub takes the new features (its chats own transit/)
- [x] Robot car park reads the shared list of paints (Tom, 2026-12-27: "Yes, car park colours")
- [ ] Robot car park: indicators and stop lamps (WebGPU: the lamp code is written in the module for it)

## Indicators (step 1)

The outer end of a wide lamp, or the foot of a tall lamp, shows amber. A lit indicator takes the place of the lamp's own light there. Each car blinks in its own step. Transit hub already passes `signal`, so its cars blink with no change in `transit/`. Seen on the Vehicles card: sedan front and rear, hatchback, small van, pickup, covered pickup, clown truck. Transit hub loads with no shader error. Waits for Tom's look.

## Stop lamps (step 2)

Tom, 2026-12-27: "Yes, stop lamps". With the brakes on, a tail lamp has a least red light that the lamps' strength does not dim, so it shows by day. A stronger red turned orange in the tone map, so the light is a least light and not an added one. The Vehicles card has Stop lamps chips (Off, On) for a car at rest; Play sets the brakes itself. Seen on the card: sedan and small van, with Lamps at 2.4 and at 0, and with the indicators on. Waits for Tom's look.

## Colours (step 3)

Tom, 2026-12-27: "Yes, colours". `CAR_PAINTS` in `shared/vehicles/sizes.ts` is the one list: 19 street paints, each with a label and its share of 100 cars. White, silver, grey and black are 56 of 100; orange, yellow and aubergine are 1 each. No neon. `carPaint(at)` gives the place in the list for a number from 0 to 1. `cars().set()` takes `paint` as that number, or as a colour of the toy's own, so no toy breaks. The rare car's green is not in the list. The Vehicles card has a Colour control in Test scene, for cars with a paint of their own choice (not the clown truck, not the rare car). Seen on the card: all 19 on the sedan; no console errors. The toys still pass their own lists: Transit hub's chats own `transit/`, Robot car park's chat owns `carpark/`.
