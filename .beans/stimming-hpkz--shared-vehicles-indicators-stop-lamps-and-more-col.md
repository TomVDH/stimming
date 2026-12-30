---
# stimming-hpkz
title: 'Shared vehicles: indicators, stop lamps and more colours on the low-poly cars'
status: in-progress
type: task
priority: normal
created_at: 2026-12-28T03:06:33Z
updated_at: 2026-12-28T08:32:53Z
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
- [x] Robot car park: indicators and stop lamps (Tom, 2026-12-27: "Yes, car park lamps")
- [x] Robot car park: the close-up sedan has its tail lamps, stop lamps and indicators (Tom, 2026-12-28: "Yes, my car's lamps")

## Indicators (step 1)

The outer end of a wide lamp, or the foot of a tall lamp, shows amber. A lit indicator takes the place of the lamp's own light there. Each car blinks in its own step. Transit hub already passes `signal`, so its cars blink with no change in `transit/`. Seen on the Vehicles card: sedan front and rear, hatchback, small van, pickup, covered pickup, clown truck. Transit hub loads with no shader error. Waits for Tom's look.

## Stop lamps (step 2)

Tom, 2026-12-27: "Yes, stop lamps". With the brakes on, a tail lamp has a least red light that the lamps' strength does not dim, so it shows by day. A stronger red turned orange in the tone map, so the light is a least light and not an added one. The Vehicles card has Stop lamps chips (Off, On) for a car at rest; Play sets the brakes itself. Seen on the card: sedan and small van, with Lamps at 2.4 and at 0, and with the indicators on. Waits for Tom's look.

## Colours (step 3)

Tom, 2026-12-27: "Yes, colours". `CAR_PAINTS` in `shared/vehicles/sizes.ts` is the one list: 19 street paints, each with a label and its share of 100 cars. White, silver, grey and black are 56 of 100; orange, yellow and aubergine are 1 each. No neon. `carPaint(at)` gives the place in the list for a number from 0 to 1. `cars().set()` takes `paint` as that number, or as a colour of the toy's own, so no toy breaks. The rare car's green is not in the list. The Vehicles card has a Colour control in Test scene, for cars with a paint of their own choice (not the clown truck, not the rare car). Seen on the card: all 19 on the sedan; no console errors. The toys still pass their own lists: Transit hub's chats own `transit/`, Robot car park's chat owns `carpark/`.

## Robot car park lamps (step 5)

Tom, 2026-12-27: "Yes, car park lamps". `rigCar` of `shared/vehicles/rig-tsl.ts` takes `lamps: { level, stop, turn }` and lights the two lamp materials on WebGPU, with the same light as `lit()` of `car.ts`. All the toy's models share one material for each finish, so the indicator's place stands in the geometry: `hub.x` and `hub.z` of a lamp's body points.

In the toy, `lamp` is a vec4 for each car: the level, the stop lamps, the left indicator, the right one. A car brakes while it slows by more than 0.5 m/s² or stands on its own wheels. It blinks to the side of the bend ahead (`bendAt` in `lane.ts`), only at a turntable's lanes, and only while it moves: the frame loop sleeps when all cars stand.

The look changed in one place: the running tail lamps are 0.36 of the toy's red, down from 0.9. The stop lamps took the old 0.9. A brighter red turns orange in the tone map.

Checked: the lamps of the eight plain kinds on WebGPU in a probe page (tail, stop, both sides, by day); in the Shaft, the numbers that the toy sends to the GPU (left on the bend of the way in and the way out, blinks that swell and fade, stop lamps only on the street). Not caught in a still in the toy: a lit indicator.

## The close-up sedan's lamps on WebGPU (step 6)

Tom, 2026-12-28: "Yes, my car's lamps". `car.ts` marks the close-up sedan's lamp materials with their part of `CLOSE_LAMPS`. `rigCar` lights them in TSL with the same numbers: tail lamps with bulbs, stop lamps, the third brake light, the indicators in the bumper and in the rear strip, the parking lights, and `back` for the reversing lamps. The WebGL shader did not change.

Two things differ from WebGL. A lit indicator darkens the pale rear strip's own colour, because that plastic is bright on WebGPU and hid the amber. There are no halos.

In the toy the headlamp mirror keeps the toy's own light. A lit part with vertex colours needed nine vertex buffers, one over WebGPU's limit, so `hub` and `axle` share one interleaved buffer there.

Checked: a test page on WebGPU (rear and front, night and day, stop, both indicators); in the Shaft, the car on the lift with its tail lamps lit, and the values that the toy sends for it (stop lamps while it stands, right indicator out of the left door, left indicator out of the right door). Not caught in a still in the toy: its stop lamps and a lit indicator.
