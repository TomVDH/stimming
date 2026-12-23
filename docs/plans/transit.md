# Transit hub: plan

Status: active · Bean: `stimming-vr8w` · Tom said yes on 2026-12-23

## Context

Tom, 2026-12-23: "much in the style of car park ehre -- I want a cros section of a transit hub -- busses and trams above -- a train nearby and a monorail overhead -- pedestrains everywhere -- a subway underneath -- same style of keen and neatly accurate pbr models".

Tom, 2026-12-23, on the first grey section: "little larger - x shaped -- subway". Read as: a larger block, and two subway lines that cross in an X.
Tom, 2026-12-23: "have a smart wall cutaway where the walls facing the camera cuta away so we have proper view of all thats going on".

The style reference is Robot car park (`carpark/`): a cutaway at night, real light on concrete and steel, a drag that turns the view.
Subway (`subway/`) is the inside of one carriage. Scramble crossing is a flat crowd from above. No toy shows a station.

Everything below that is not in Tom's words is a proposal. Tom corrects it.

## The moment

- A block of city, cut open at night. Six lines stop in it, one above the other. The two subway lines cross in an X.
- Tap the subway. Its lights come down the tunnel, it brakes, the doors open.
- A crowd steps out and climbs through the section: escalator, concourse, escalator, street. It splits to the trams, the buses, the train and the monorail.
- The doors shut and the train pulls out. The last people reach their stops.

## The hand

| Gesture | Does |
|---|---|
| Tap a line with no vehicle at the stop | Calls its next vehicle |
| Tap a vehicle at its stop | Shuts the doors and sends it off |
| Drag | Turns the block all the way round. The walls that face the camera sink out of the way |
| Keys | 1 to 6: the six lines. Left and right arrows: turn 30 degrees. Home: the front. R: Reset |

- A tap on a line that is already moving does nothing.
- Left alone, each line keeps a slow timetable of its own. `shared/slowtv.js` calms the toy, runs it out and stops the loop.
- No sound until Tom names a layer.

## Approaches

| Layout | For and against |
|---|---|
| **A. All lines side on** (Tom's yes) | Every vehicle shows its full side, as the cars do in Robot car park. People board towards the viewer. One lens holds it all |
| B. The subway crosses, end on | More like a real crossing of lines. The subway shows only its nose, and its crowd is hidden |
| C. A strip of 120 m that pans | Bigger people and longer trains. The whole hub never shows at once |

The rest of this plan is layout A, with the subway in an X (Tom, 2026-12-23).

## The section

![The section to scale](transit-section.svg)

The block is 66 m wide and 35 m deep. x runs along the lines, y is height over the street, z comes to the viewer. The front is at z 10.5 and the back at z -24.5.

| Level | Floor, y (m) | What stands there, front to back |
|---|---|---|
| Monorail | +9.7 | Platform (z -8.5 to -12.5), then the beam at z -14. Light roof at +14 |
| Street | 0 | Pavement, bus lane (z 3.75), island, two tram tracks (z -3.5 and -7), a broad platform, two train tracks (z -18 and -22.2) |
| Concourse | -5.4 | Ticket gates, kiosks, columns; 4.2 m clear |
| Subway A | -11.2 | Two tracks between two platforms, turned 18 degrees: its right end lies back |
| Subway B | -16.6 | The same, turned the other way, under line A. The lines cross at z -7 |

- Both subway lines stand in one open hall, 12.7 m high. Line A runs over line B on piers.
- Traffic keeps right. So the front bus and tram open their doors to the viewer.
- The train's rails lie 0.46 m low, so trams and train share one broad platform.
- The lines run on past the block: the beam on its columns, the rails on their bed, each subway line in one round tube with both tracks. They end in the dark, so no vehicle appears or vanishes in the light.
- The hall and the concourse have an outer wall on all four sides. A wall that faces the camera sinks to a low stub, and rises again when it no longer faces the camera. Each tube is open on the camera's side.
- The lines on the camera's side end near the block, so that they do not hide it.
- The cut faces show slab, joint, soil layers and pipes.
- The view looks down about 18 degrees. At that angle the train shows over the trams and under the monorail.

## How people move

```mermaid
flowchart TB
  M[Monorail platform +9.7] <--> P[Broad platform: tram and train]
  P <--> C[Concourse -5.4]
  I[Island: tram] <--> C
  F[Pavement: bus] <--> C
  F <--> I
  C <--> A1[Subway A, near platform]
  C <--> A2[Subway A, far platform]
  C <--> B1[Subway B, near platform]
  A1 <--> B1
  A2 <--> B2[Subway B, far platform]
  F <--> X[Street, off the block]
```

- Two flights where the lines cross join subway A and B. The far platform of B has no other way out.
- Escalators run along x, so each one shows as a diagonal. A stair lies next to each. One glass lift joins the concourse, the broad platform and the monorail.
- Each person picks one goal: another line or the street. The route is a chain of short paths, worked out once.
- Speeds: 1.3 m/s on foot, 0.5 m/s on an escalator, 0.6 m/s on a stair. People wait at a door until others have left the vehicle.
- They keep apart by lanes and small offsets, not by a full crowd simulation.
- About 400 people on Standard, 250 on Low, 600 on High.
- The timetable and the routes are pure modules with tests: nobody stands in a track, and every route ends.

## Vehicles, real sizes

Typical sizes for each kind of vehicle. No real operator, maker or livery.

| Vehicle | Length | Width | Height | Details that must be right |
|---|---|---|---|---|
| City bus | 12.0 | 2.55 | 3.0 | 5.9 wheelbase, 0.96 wheels, low floor at 0.33, three doors |
| Bendy bus | 18.0 | 2.55 | 3.0 | Two bodies, a bellows, three axles, four doors |
| Tram, 5 parts | 32.0 | 2.65 | 3.5 | 1.435 gauge, 0.6 wheels, low floor at 0.35, pantograph to a wire at 5.5 |
| Train, 2 cars | 50.0 | 2.82 | 4.25 | 0.86 wheels, two bogies a car, floor at 0.78 over the rail, pantograph |
| Monorail, 3 cars | 43.5 | 2.95 | 5.1 | Sits over a beam 0.85 wide and 1.5 high; skirts reach 1.4 below the beam top |
| Subway, 3 cars | 52.5 | 2.70 | 3.6 | 0.85 wheels, floor at 1.05 over the rail, third rail, four doors a car side |

All in metres. The windows show a lit inside with seats, poles and people.
Speeds are real or slower: a vehicle comes in at 8 to 12 m/s and brakes at 1 m/s². Doors take 2.5 s.

## The light

- Night by default. `shared/daytime.js` drives the hour, as in Robot car park.
- Lamps that belong there: strips over the concourse and the subway, street lamps, a few shop fronts, the light inside each vehicle, headlights.
- The subway is cooler, the concourse warmer, the street mostly dark. The light comes from lamps on concrete, tile, steel and glass, never from glowing edges.
- A lit vehicle throws its window light on the platform as it passes.
- A light haze in the tunnel and the street, on `shared/fogvolume.js`, last.

## Shared parts

| Part | Use |
|---|---|
| `shared/surfaces-gl.ts` | Concrete, painted metal, steel, pavers |
| `shared/daytime.js`, `fogvolume.js`, `volnoise.ts`, `smoke.js` | Hour, haze |
| `shared/detail.js`, `slowtv.js`, `devrows.js` | Pixel ratio and slow-frame steps, sleep, Dev rows |
| `shared/figures.ts` | Not for the crowd. It draws flat ink figures; these people need volume and light. Its walk is the model |

Two parts do not exist yet, and other toys could use them. Each needs its own bean and Tom's yes when its step comes:

1. **People**: real 3D walkers, instanced, with the walk in the vertex shader. Proposed as `shared/people.ts`.
2. **Strip lamps**: many tube lamps for the price of a few. Robot car park has its own in `carpark/src/scene/lamps.ts`. A second toy means a shared module, not a copy.

## Stack and budget

- Scene: three.js 0.170, WebGL, TypeScript in `transit/src/`. No downloads.
- 60 fps on Tom's screen, never under 30. At most 250 draw calls and 1.5 million triangles.
- One merged mesh for each material of the building. One instanced mesh for each material of a vehicle kind. The crowd is one draw for each body type.
- One light casts shadows. People get a soft contact shadow.
- Slow-frame steps: pixel ratio, then haze size, then shadow rate, then the crowd.
- Reduced motion: no timetable, people stand. A tap shows the vehicle at its stop with no travel.
- A narrow stage keeps the middle 36 m in view.
- The toy's own files stay well under 2.5 MB. Size L.

## Name

Id `transit`, name "Transit hub". The Dutch name, the motto and the tier are Tom's. Start: the Lab, not Slate (Tom's yes, 2026-12-23).

## Files

| File | Holds |
|---|---|
| `transit/index.html`, `tsconfig.json` | The page and the 0.170 importmap |
| `src/main.ts`, `setup.ts`, `state.ts`, `loop.ts`, `view.ts`, `input.ts` | Boot, renderer, loop, camera, hand |
| `src/dims.ts` | Every size in this plan, once (pure) |
| `src/lines.ts` | The timetable and each vehicle's run (pure, tested) |
| `src/routes.ts`, `crowd.ts` | The paths and the people on them (pure, tested) |
| `src/scene/` | One module for each level, each vehicle, the light, the haze |
| `src/ui/bar.ts` | The bar, Settings and Dev rows, the camera's point of view first |

Also `docs/toys/transit.md`, `src/README.md`, `tests/transit-*.test.mjs`, and one entry in `toys.json`.

## Build order

Each step is one child bean, one commit and one look by Tom. The next step waits for his word.

1. **Grey section.** Page, bar, camera, drag, all levels in grey at true size, the walls that open.
2. **Lines.** Grey boxes of the true size run, stop and leave. Tap and timetable work.
3. **Crowd.** Grey walkers on their routes, escalators included.
4. **Subway train.**
5. **Bus,** then the bendy bus.
6. **Tram.**
7. **Train.**
8. **Monorail,** with its beam.
9. **People,** for real.
10. **Building,** one level at a time: the subway, the concourse, the street, the monorail station, then the cut faces.
11. **Fittings,** one kind at a time: escalators and stairs, lift, gates, shelters, signs.
12. **Light,** one part at a time: night and strips, street lamps, vehicle light, headlights.
13. **Haze.**
14. **Hardening.** Reduced motion, hidden tab, sleep, three pane sizes, frame time, console.
15. **Toy doc and Lab tile.** The tile is a menu change: its own bean and Tom's yes.
