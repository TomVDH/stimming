# Shared cars (`shared/cars.js`)

Status: built; Tom, 2026-12-06: "Looks good" (design: "Approve it") · Bean: `stimming-zkn9`
Moved, 2026-12-24: the files are in `shared/vehicles/` now. See [vehicles.md](vehicles.md).

Tom, 2026-12-06, on Leaky condo's street: "Too empty". On what goes first: "Parked cars". On where they live: "cars could be use ful as something invoked by this and as a shared module for other toys (e.g. the traffic toys we have, train ride etc)".

## Intent

Leaky condo's street is empty. Two parked cars in the near parking lane fill it.
The cars are a shared module, so later toys can call it: Interchange, Train ride and the other traffic toys.

## Goals

- `makeCar(keep, { kind, paint, seed })` builds one parked car at close-up fidelity, about as fine as the lot's excavator.
- Three kinds to start: sedan, hatchback, small van.
- Leaky condo places two cars in the near parking lane.
- City lab gets a Cars kind: each kind on the turntable.

## Non-goals

- A cheap merged version for instancing in the traffic toys. That is a later bean.
- Moving cars, lit lamps, drivers, or traffic.
- Cones and puddles: their own changes, after this one.

## Anti-goals

- A car that hides the block's middle or its lit bottom lift.
- Bright or neon paint (Tom, 2026-11-30: practical lamps, real materials).
- A brand, a badge or text on a plate (AGENTS.md rule 11).

## Approaches

| | Approach | Trade-off |
|---|---|---|
| **Picked** | A shared module, `shared/cars.js`, with its own door | Any toy can call it; a change in `shared/` on its own bean |
| | A near-kit part, `shared/megacity/near/cars.js` | Shared, but filed under Megacity; Tom wants it for other toys too |
| | Leaky condo's own `tarpwrap/cars.js` | No shared change; no bench, no reuse |

## The car

- **Frame.** Metres. The origin is on the ground under the car's centre; the car points along +x; +y is up.
- **Body.** A side profile with wheel arches, extruded across the car with a bevel for round edges. A narrower glasshouse sits on the belt line, with body-colour pillars and roof.
- **Parts.** Bumpers in dark plastic, head lamps and tail lamps (unlit), door mirrors, door seams, a blank plate front and back, tyres and five-spoke rims from lathe profiles.
- **Paint.** Wet: a clear coat with a low roughness. The toy picks the colour; the default palette is muted.
- **Draw calls.** Parts merge into one mesh a material: about six a car.

## Leaky condo

- Two cars in the near lane (z about 4.4): one in front of the block's left corner, one in front of the lot fence, left of the gate.
- The block's middle stays clear, so its lit bottom lift shows.
- Placement in `tarpwrap/main.js`; the cars join the load step "The street".

## Left to the builder

Exact sizes and shapes inside the plan above, the default palette, the two cars' kinds and places (tuned in the pane, then Tom judges).

## Check

- `npm run check` passes; the console is clean at load.
- The page sleeps when idle: the cars add no per-frame work.
- Tom judges the opening shot live, on the plain URL.

## Build steps

One worker, in this session, in order. Tom looks once, at the end of step 3.

1. `shared/cars.js`: `// @ts-check`; `makeCar(keep, { kind = 'sedan', paint, seed = 1 })` returns `{ group, length, width, height, body }` (`body` is the paint, to recolour); `CARS` lists the kinds with a label each. An unknown kind throws a `RangeError`. `paint` takes a hex number or a `Color`. Every geometry, material and texture goes through `keep`. Check: `npm run check`.
2. `citylab/index.html`: a Cars kind with the three kinds as variants; the Paint row sets the body colour. Check in the pane: each kind, night and studio; console clean.
3. `tarpwrap/main.js`: two cars in the near lane; add them to "The street". Tune the places from the opening camera. Then Tom judges live.
4. Docs: `shared/AGENTS.md` (a `cars.js` row), `citylab/AGENTS.md`, `docs/toys/tarpwrap.md` (Shared modules, a Cars line). Bean lines. Commit through `tools/commit.sh`, push.
