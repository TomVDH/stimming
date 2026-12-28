# Robot car park: plan

Status: active · Bean: `stimming-i9j0` · The next models and two entrances: [carpark-models.md](carpark-models.md)

## Context

Idea 381 "Robot car park" in `docs/toy-ideas.md`, group E: a cutaway of an automated parking tower; pallets slide like a tile puzzle; ask for a car and the tower shuffles it to the exit.
Tom kept it on 2026-12-06 (`docs/toy-shortlist.md`, epic `stimming-p0bu`). It starts in Slate.
No built toy is close. `shared/vehicles/car.ts` (Tom, 2026-12-06: "Looks good") draws the cars.

Tom's words (2026-12-06): "ok" to the moment below, "ok" to the Scene stack, then "ok" to this plan.

The moment (Tom said ok):
- The tower stands at night, its front face cut open. Cars stand on steel pallets, one gap per floor.
- Tap a parked car. The tower wakes: pallets slide one by one, the car comes down and rolls out of the exit bay. Then the tower goes quiet.
- Motion is slow and heavy, at real machine speed, with a short pause between moves.
- A new car drives in and the tower stores it, so the puzzle never runs out.

My calls (correct any of them):
- Id `carpark`, name "Robot car park". No Dutch name until Tom gives one.
- Stack type: Scene. three.js 0.170, TypeScript in `carpark/src/`.
- The tower is a slide puzzle in the plane of the cutaway: 6 bays wide, 5 floors high. Floors 0 to 3 start with one gap each; the top floor is full. 26 cars. Two rows and 52 cars since 2026-12-23: see the two-row section.
- Any pallet next to a gap can slide one bay into it, or lift or lower one floor into it. A plain lift-and-slide tower cannot bring a car to one exit bay, so every slot can do both (found in step 1).
- To fetch a car, the tower moves gaps round it until its pallet stands at the exit bay: bay 0 on the ground floor, at the left end. The car drives out to the left.
- Cars stand side on, nose left, so the cutaway shows each profile.
- A tap during a run waits in a queue of one. More taps in that time do nothing.
- A new car arrives after each car leaves. It backs in onto the empty pallet at the exit bay and stays there.
- View: front on, a little from above and to one side, the whole tower in frame. Camera POV in Dev rows (`?dev`).
- No sound in the MVP. Each sound layer waits for Tom to name it.
- No downloads. Everything is drawn in code. Target size well under 2.5 MB.
- Size M.

## Rules that bind this work

- Toy work commits on `main` in the shared checkout through `tools/commit.sh`. `toys.json` goes in as hunks.
- One visual change per step. Tom judges each step live before the next one starts.
- The Slate tile in `index.html` is a menu change: its own bean, Tom's yes.
- No edit in `shared/`. `shared/vehicles/car.ts` is used as it is.
- Never start a server or a browser. Check in the in-app pane on Tom's `localhost:8000`.

## Model

The tower is a grid of slots, `bays x floors`. Each slot holds a pallet or a gap; each pallet holds a car or no car.
A fetch is a list of moves, worked out in full before the first move starts. A move is one pallet that slides one bay, or one pallet that lowers or lifts one floor.
The planner is a weighted A* search on the pallet's slot and the gap set. The two-row section below gives its steps and times.
A move starts when its two slots are free, so moves on separate slots run at the same time. The planner is pure and gets a `.test.mjs`: every plan ends with the car at the exit, and no two moves share a slot at one time.
Each move eases in and out: 3.6 s a slide and 3.1 s a lift with a van, 0.3 s between moves. An empty pallet pulls at about 1 g at most (Tom, 2026-12-24: "Slow the Tower"). Real towers are much slower. Dev rows tune all three.

## Files

New, all under `carpark/`:

| File | Holds |
|---|---|
| `index.html`, `tsconfig.json` | Page with the 0.170 importmap word for word from `docs/standards/code.md`; tsconfig as `press/tsconfig.json` |
| `src/main.ts`, `setup.ts`, `state.ts`, `loop.ts`, `view.ts` | Boot, renderer, state, frame loop, camera |
| `src/tower.ts` | Slot grid, the move planner and the clock. Pure: gets a `.test.mjs` |
| `src/park.ts` | The live tower: the grid and the car on each pallet |
| `src/run.ts` | One fetch: the shift, the drive out, the new car |
| `src/input.ts` | Tap a car; the pointer shows which cars it can take |
| `src/scene/` | World, tower frame, pallets, cars |
| `src/ui/bar.ts` | Bar spec for `initPage`: Reset, Dev rows |

Also: `toys.json` entry with `"slate": true`, `docs/toys/carpark.md` from `_template.md`, this plan, `tests/carpark-tower.test.mjs`.

## Steps (Tom judges each one)

1. **Scaffold and the puzzle.** Page, shell, bar, camera, Dev POV rows. Grey blocks: the frame, the pallets, box cars. Tap a car: the pallets shuffle it to the exit bay and it drives out. A new box car backs in.
2. **The cars.** Real cars from `shared/vehicles/car.ts`, a mix of kinds and paints.
3. **The tower.** Steel columns and beams, rails, lift chains, concrete floor, the exit bay with its door.
4. **The light.** Night. Practical lamps per floor, a warning beacon that turns while the tower moves, light haze.
5. **Hardening.** Reduced motion, hidden tab, idle sleep, three pane sizes, perf budget, clean console.
6. **Toy doc and tile.** `docs/toys/carpark.md` complete. The Slate tile on its own bean with Tom's yes.

## Two rows, drag to turn (`stimming-eecj`)

Tom, 2026-12-23: "can we have multiple rows in y to add also x -- we want two dimensions". He picked layout A of three.

| Layout | For and against |
|---|---|
| **A. Two rows, open front and back; drag turns the tower** (picked) | Every car shows and takes a tap. Needs a new planner and fewer draws |
| B. Two rows, back wall kept | Less work, but the back row stays half hidden |
| C. A round tower | A new toy, not a change |

- Grid: 6 bays, 5 floors, 2 rows: 60 slots. Each row keeps one gap on each floor under the top: 8 gaps, 52 cars.
- A pallet can slide, lift or cross to the other row. A crossing takes 2.4 s.
- Planner: each step brings one of the three nearest gaps in front of the pallet, then moves the pallet in. A plan takes about 1 ms, 70 ms at most. A shift takes about 36 s, 54 s at most.
- The solid back wall and the crossed bars are gone.
- Later, one at a time: the in and out lanes at the door, then the controls.

## In and out lanes (`stimming-zo3o`)

Tom, 2026-12-23: "ensure we have a bit of an in/out funnelway in which the car deposit and extract".

- Two lanes, 3 m wide, meet at a turntable in front of the door. Each leaves the table at 26 degrees, bends, then runs along the street.
- Out: the car drives onto the table, the table turns it to the out lane, and it drives off.
- In: the next car drives onto the table, turns round, and backs into the bay. So 53 cars exist: 52 in the tower and one that waits.
- A leaving car comes back out of sight as the next car.
- The barrier stands across the in lane, with its post on the island. The waiting car has its headlights on.

## The larger garage (`stimming-vhnu`)

Tom, 2026-12-23: "get a far larger and deeper garage -- up to 4 horizontal roaws", then "taller and wider pls -- we want far moer". He said yes to 10 bays, 8 floors and 4 rows: 292 cars in the tower and one that waits.

- `B`, `F` and `R` in `src/park.ts` set the size. The steel, concrete, chains, lamps and haze follow it; the camera, the fog and the shadow box do not.
- Planner: three searches, from a strong pull to the goal to a weak one. The plan with the shortest run wins.

Later, only when Tom names them: sound layers, a street outside.
