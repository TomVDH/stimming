# Band 8: fifteen hands-on toys: plan

Status: active · Bean: `stimming-p0bu` (epic) · Tom, 2026-12-06: "Do them all in subsessions -- first a good plan first that sonnets could execute"

## Context

Tom asked for the most hands-on toys in the pool that nobody has built yet. Each one is a skill or a feel the hand returns to.
Each toy gets one Sonnet session that builds from this plan. This file is that session's toy plan; no `docs/plans/<id>.md` is needed.
The fifteen ideas come from `docs/toy-ideas.md`. None is built, none is in Cut.

## Done before the sessions start

The band 8 chat made these, in one commit, so no session touches a shared file:

- One `toys.json` entry per toy, with `"slate": true`, `tech.tier` `"three"` and null for the unknowns.
- One `feature` bean per toy, parent `stimming-p0bu`, with the step checklist.

A session never edits `toys.json`, `index.html`, `shared/`, `tools/` or another toy's files. It needs one of those? Stop and ask Tom.

## The recipe (every toy)

### Read first

1. `AGENTS.md`, `docs/standards/code.md`, `docs/standards/typescript.md`, `docs/guides/new-toy.md`.
2. Your toy's section below.
3. The model toy: Lathe. Its scaffold commit is `ada286b4` (`git show ada286b4`). Read `lathe/index.html`, `lathe/src/main.ts`, `setup.ts`, `state.ts`, `loop.ts`, `view.ts`, `ui/bar.ts` and `scene/world.ts`.

### Files you make

| File | Start from |
|---|---|
| `<id>/index.html` | `lathe/index.html`. Change the title, the `stage--<id>` class, the stage colour, the `aria-label`, the intro name and the `h1`. Keep the importmap word for word. |
| `<id>/tsconfig.json` | `lathe/tsconfig.json`, unchanged |
| `<id>/src/main.ts`, `setup.ts`, `state.ts`, `loop.ts`, `view.ts` | The Lathe files of the same name. Set `TOY = '<id>'`. |
| `<id>/src/ui/bar.ts` | `lathe/src/ui/bar.ts`. Keep `initPage({ id: TOY, silent: true, bar: {...} })`, Reset, help rows, `quality: true`, Dev rows. |
| `<id>/src/scene/*.ts` | Your scene parts, one concern per file |
| `<id>/src/<sim>.ts` | The pure physics, no three.js import, so a test can load it |
| `tests/<id>-<sim>.test.mjs` | Like `tests/lathe-profile.test.mjs`: the pure maths only |
| `docs/toys/<id>.md` | `docs/toys/_template.md`; every section, "None." where empty |

### Page rules (short; the full text is `docs/standards/code.md`)

- Stack type: Scene. three.js 0.170, named imports only, TypeScript in `<id>/src/`. `npm run dev` builds `dist/main.js`; never commit `dist/`.
- Procedural only. No downloaded model, texture, sound or font. Text uses Iosevka Term Slab or B612 from the shell.
- Size: well under 2.5 MB of own files.
- Frame loop: full rate on input or motion in flight; asleep 60 s after the last input; `whenVisible` stops it when hidden. Idle means no rAF.
- Reduced motion: no ambient drift; gestures still answer, more softly.
- Pointer: capture on press; `pointercancel` and `lostpointercapture` end the gesture. A flick speed is the pointer velocity over its last 80 ms.
- Sound: none in the MVP. Propose each sound to Tom; build none without his yes.
- `try`/`finally` round `step()` and `render()`. A boot failure shows `.fail`. The console stays clean.
- Settings persist under `stimming.<id>.<key>`. A best score persists under `stimming.<id>.best`.
- Expose the camera as Dev rows under `?dev`, like Lathe.
- Comments: ASD-STE100, one fact per line, twelve words or fewer (`.claude/rules/adjudant-code.md`).
- No neon. One warm practical lamp or a low sun, real materials, soft shadows, a little haze.

### Steps (every toy)

| Step | What | Stop? |
|---|---|---|
| 1 | Scaffold and the core action: the page boots, the place is blocked in with simple lit shapes, and the one action in your section works with its physics. The bar has Reset and help rows. | **Yes. Push, report to Tom, wait.** |
| 2 | The look: materials, light, the place. One pass. | Yes |
| 3 | The feel: feedback, the fail state, the score. | Yes |
| 4 | Hardening: phone sizes, reduced motion, idle sleep, hidden tab, slow-frame step, toy doc complete. | Yes |

Build step 1 only. Go on to a step only when Tom says so in your session.
Tom may change your section. His word wins over this file; write his change into your section in the same commit.

### Checks before each push

1. `npm run check` gives 0 errors for your toy. `node --test tests/<id>-*.test.mjs` passes.
2. Open `http://localhost:8000/<id>/` in the in-app pane. Never start a server, never use Playwright or Chrome.
3. The console is clean at load and in play. Try the action ten times.
4. Look at 1280 px and at 375 x 812.

### Commit

`tools/commit.sh -m "<Name>: step 1, scaffold and <action> (<bean-id>)" -- <id>/index.html <id>/tsconfig.json <id>/src tests/<id>-<sim>.test.mjs docs/toys/<id>.md .beans/<bean file>`
Tick the step in your bean in the same commit. Pass only your own paths.

### Report to Tom

Plain, short English. What works, what to try, the URL. End with a "👉 YOUR MOVE, TOM" block, easiest first.

---

## The fifteen toys

Each section: the one action, the scene, the input, the physics, the bar, and what to keep apart.

### 1. Skipping stones (`stones`, idea 298)

- **Action:** flick a flat stone low over a lake. Count the skips.
- **Scene:** a calm lake at dusk, seen low from the shore, behind the throwing hand. A far tree line. One low sun.
- **Input:** press, drag back, flick forward and release. Flick speed sets the stone's speed. The launch angle is fixed at 4 degrees; where you let go does not matter. Where you press, left or right, sets the heading; a faint dotted line shows it.
- **Physics (`skip.ts`):** gravity 9.8. At each water touch, a skip needs horizontal speed over 2.5 m/s and an entry angle under 20 degrees. A skip keeps 0.85 of horizontal speed and sends the stone up at 0.55 of its down speed. Otherwise the stone sinks with a small splash.
- **Water:** a plane with a ripple shader. Each touch adds a ring source (position, start time) to a uniform array of 32. Each ring grows at 1.2 m/s and fades over 4 s.
- **Bar:** Stone choice (Flat, Round, Heavy: different loss and lift), Reset. Show the skip count small near each touch. Best count persists.
- **Test:** the skip rule and the speed loss.

### 2. Boomerang (`boomerang`, idea 300)

- **Action:** throw a boomerang across a field. It curves home. Catch it.
- **Scene:** an open grass field, late afternoon, from the thrower's eyes. Long shadows.
- **Input:** drag back and release. The release direction sets the heading; the flick speed sets the speed.
- **Physics (`flight.ts`):** keep it simple, not full aerodynamics. Each step: a sideways pull, always across the velocity in the ground plane, of v² / R, with R about 12 m. Lift up equals gravity at the throw speed and falls with v². Drag 0.02 v². Spin is visual only. The path is a closed loop that climbs, turns and comes back.
- **Catch:** when it passes within 1.5 m of the camera and below 2.5 m, a tap in that window catches it. A miss: it lands and skids in the grass.
- **Bar:** Wind (Off, Light, Gusty: a slow sideways push), Reset. Catches in a row; best persists.
- **Test:** an ideal throw with no wind returns within 2 m of the start.

### 3. Paper plane (`paperplane`, idea 299)

- **Action:** throw a paper plane. It glides, loops or stalls, by how you threw it.
- **Scene:** a tall empty office atrium in the evening. Practical lamps, a stone floor, the plane in white paper.
- **Input:** drag back and release. Flick speed sets the speed; flick angle sets the pitch; sideways part sets a small turn.
- **Physics (`glide.ts`):** the phugoid glider. State: speed V, path angle γ, heading ψ. dV/dt = −g sin γ − D V². dγ/dt = (g/V0² · V² − g cos γ) / V. V0 is the trim speed of the fold. Too fast: it loops. Too slow: it stalls and dives. It lands and slides on the floor.
- **Bar:** Fold choice (Dart: fast and straight; Glider: slow and wide; Looper: tight), Reset. Longest flight distance persists.
- **Test:** a throw at V0 and γ = 0 keeps a steady glide.

### 4. Yo-yo (`yoyo`, idea 301)

**Scrapped (Tom, 2026-12-06): archived after step 2.**

- **Action:** throw the yo-yo down, let it sleep, tug it home.
- **Scene:** a close side view. The string comes down from the top of the frame; the pointer is the hand. A warm room behind, out of focus.
- **Input:** a fast drag down throws. Holding still lets it sleep. A quick upward tug brings it back.
- **Physics (`yoyo.ts`):** one dimension along the string. Down: a = g / (1 + I / (m r²)) with r the axle radius. At the string's end: with spin over the minimum, it sleeps; spin decays with τ = 6 s. A tug while spin is over the minimum: it climbs back. Too little spin: it hangs limp; a slow drag up winds it back. A sideways move swings the string as a pendulum.
- **Bar:** Axle choice (Fixed: short sleep; Bearing: long sleep), Reset. Longest sleep persists.
- **Test:** the down acceleration, and that a tug fails under the minimum spin.

### 5. Juggler (`juggler`, idea 302)

**Scrapped (Tom, 2026-12-06): archived after step 1.**

- **Action:** add balls to the pattern until it breaks.
- **Scene:** no hands (Tom, 2026-12-06: "do without hand s"). The balls juggle in front of a stage curtain. One spotlight.
- **Input:** a tap adds a ball. A drag up or down sets the throw height.
- **Physics (`pattern.ts`):** the hands throw a cascade by themselves (odd counts) or a fountain (even). Use Shannon's juggling rule: (F + D) · H = (V + D) · N, with H = 2 hands, N balls, D the dwell time, V the empty time, F the flight time. F = 2 √(2h / g) from the height h. When F is too short for N, the throws collide and the pattern breaks: balls fall, bounce and roll. Throw error grows with height, so very high patterns break too. After a drop it restarts with 3.
- **Bar:** Reset. Most balls held for 10 s persists.
- **Test:** the needed height for 3, 5 and 7 balls.

### 6. Whip crack (`whip`, idea 319)

- **Action:** flick the whip. The loop runs out to the tip and cracks.
- **Scene:** a dusty barn yard at dawn, low warm light, fine dust in the air.
- **Input:** the pointer is the handle. A fast flick out and back sends a loop along the whip.
- **Physics (`rope.ts`):** a Verlet chain of 40 segments. Mass falls toward the tip, so the tip speeds up. The handle follows the pointer with a little lag. When the tip speed passes the crack speed, a crack fires: a small bright cone at the tip and a puff of dust. At most one crack in 300 ms.
- **Bar:** Length choice (Short, Long), Reset. Cracks in a row persists.
- **Keep apart:** no target in the MVP. Tin cans on a post can come later, if Tom wants.
- **Test:** a whip with even mass never reaches the crack speed from a slow move.

### 7. Tilt maze (`tiltmaze`, idea 280)

- **Action:** tilt the board and steer a ball past the holes to the goal.
- **Scene:** a wooden labyrinth board on a table, seen from above and a little in front. One lamp. A steel ball.
- **Input:** the pointer's place on the board sets the tilt, at most 8 degrees on each axis. Keys: arrows.
- **Physics (`roll.ts`):** a rolling ball: a = (5/7) g sin(tilt) on each axis. Walls are boxes; the ball bounces off them with restitution 0.3. A hole takes the ball when its centre is inside the hole and its speed is low; then the ball drops and comes back at the start.
- **Boards:** three hand-made layouts, kept as data in `boards.ts`.
- **Bar:** Board choice (1, 2, 3), Reset. Best time per board persists.
- **Test:** the wall bounce and the hole capture rule.

### 8. Pencil sharpener (`sharpener`, idea 259)

- **Action:** turn a pencil slowly in a small sharpener. Make one long unbroken curl.
- **Scene:** a desk close up. A metal hand sharpener, a painted pencil, one lamp.
- **Input:** a circular drag around the pencil turns it. The turn speed comes from the pointer's angle around the centre.
- **Physics (`curl.ts`):** each turn adds to one shaving. The shaving is a cone spiral ribbon, wood inside, a painted rim. The curl breaks when the turn speed jumps too much or goes too fast. A broken piece falls to the desk. The pencil grows a point; when it is sharp, a fresh pencil comes in.
- **Bar:** Pencil colour (Yellow, Red, Green), Reset. Longest curl in cm persists.
- **Test:** the break rule from a list of turn speeds.

### 9. Tape measure (`tapemeasure`, idea 248)

- **Action:** pull the tape out, let go. It whips back and wobbles.
- **Scene:** a big tape measure on a wooden desk, seen from the side and above.
- **Input:** drag the hook out up to 3 m. Release: the spring pulls it back. A tap on the case lock stops it.
- **Physics (`tape.ts`):** the spring force grows with the length out. Near the end the hook slams the case; the case jumps. A long, fast return lifts the blade off the desk: the blade is a bending strip of Verlet points with stiffness in the up and down plane.
- **Marks:** cm and mm marks drawn in code onto a canvas texture.
- **Bar:** Lock (on or off), Reset.
- **Test:** the return speed from 1 m and from 3 m.

### 10. Card riffle (`riffle`, idea 270)

- **Action:** split the deck, riffle the halves together, bridge them.
- **Scene:** 52 cards on dark green felt, seen from above at an angle. One lamp.
- **Input:** drag down the middle to split. Press and drag up: the halves bend and the cards drop from the thumbs in turn, so they interleave. Release: the cards arc and fall square. Fan (a double tap spreads the deck) comes in step 3.
- **Cards:** instanced planes. A bend per card in the vertex shader. Faces and backs are drawn in code: plain pips and a plain back pattern. No brand designs.
- **Physics (`riffle.ts`):** the drop order takes 1 to 3 cards from each side at random, weighted to 1.
- **Bar:** Back colour (Red, Blue), Reset.
- **Test:** a riffle keeps all 52 cards, each once.

### 11. Typewriter (`typewriter`, idea 244)

- **Action:** type. The bell rings near the margin. Mash keys and it jams.
- **Scene:** a mechanical typewriter on a desk, seen from above and in front. One desk lamp. No brand name on the machine.
- **Input:** the real keyboard types. A tap on an on-screen key types too. Return: the carriage lever.
- **Mechanics (`machine.ts`):** each key swings a typebar up to the paper. The letter is drawn into the paper's canvas texture in Iosevka Term Slab, with a small random shift in line and ink. The carriage steps one place. At 5 places from the right margin the bell marks it. Return slams the carriage back and the paper moves up one line. Two keys within 40 ms jam: the two typebars stick together until you tap them.
- **Bar:** New sheet, Ribbon choice (Black, Red), Reset.
- **Test:** the jam rule and the margin bell place.

### 12. Parcel sorter (`sorter`, idea 294)

- **Action:** flip the gates to send each parcel to its own chute.
- **Scene:** a small parcel hub at night, seen at an angle from above. Belts, two gates, three cages. Work lamps.
- **Input:** a tap on a gate flips it.
- **Mechanics (`belts.ts`):** parcels move along belt paths kept as lines. Each parcel has one of three label colours; each cage has one. At a gate, the parcel takes the gate's branch. Right cage: it counts. Wrong cage: it lands there and the run breaks. The pace grows over time. Parcels that bunch up at a gate jam it.
- **Bar:** Pace choice (Calm, Busy, Rush), Reset. Sorted in a row persists.
- **Keep apart:** Robot car park shuffles pallets in place. This toy is about flow and timing, not a tile puzzle.
- **Test:** the routing for each gate state.
- **Later (Tom, 2026-12-06: "we want the scale to be greater later -- to hyper-industrali shenzen style -- like insane scale"):** a far bigger hub. Not part of steps 1 to 4 until Tom says so.

### 13. Marble run (`marblerun`, idea 281)

- **Action:** place track pieces on a wall. A lift keeps the marbles looping. On the way, the marbles set off small chain reactions (Tom, 2026-12-06: "marble rube goldberg").
- **Scene:** a pegboard wall in a workshop. Wooden pieces, glass marbles, one lamp.
- **Input:** a tap on a grid cell cycles its piece: empty, ramp left, ramp right, flipper, drop, bell, seesaw. A drag moves a piece.
- **Gadgets:** a bell rings when a marble hits it. A seesaw tips under a marble and flings the one on its far end. In step 3: a row of five dominoes, a cup that tips after three marbles, a lever gate that one marble opens for the next.
- **Physics (`run.ts`):** marbles roll in the wall plane only (2D), drawn in 3D. Circle against line segments, gravity, restitution 0.4, rolling drag. A flipper turns each time a marble passes. A paddle lift on the right carries marbles back to the top.
- **Bar:** Marbles choice (4, 8, 16), Clear, Reset.
- **Keep apart:** Galton board is cut. No pins, no bins, no histogram.
- **Test:** a marble on a ramp leaves at the low end.

### 14. Pizza toss (`pizza`, idea 318)

- **Action:** toss the dough with spin. It stretches wider each toss. Catch it.
- **Scene:** a pizzeria counter at night. Flour in the lamp light.
- **Input:** a drag up with a curve tosses the dough. The curve sets the spin. To catch, the pointer must be under the dough as it comes down, within 30 percent of its radius from the centre.
- **Physics (`dough.ts`):** the radius grows with spin squared on each toss. The dough droops by its radius under gravity; the rim stays thicker. Too much spin tears holes. A missed catch drapes over the counter.
- **Bar:** Dough choice (Small, Large), Reset. Widest caught dough persists.
- **Keep apart:** Plate spinning is cut. Here you toss, stretch and catch; nothing stays up on sticks.
- **Test:** the stretch per toss and the tear limit.

### 15. Paper tear (`papertear`, idea 267)

- **Action:** tear a sheet your own way. The edges fray.
- **Scene:** a sheet on a desk, seen from above. One lamp, a soft shadow under each piece.
- **Input:** press on an edge and drag: the tear follows the drag. A slow drag tears clean; a fast drag tears rough. A drag on a piece moves it.
- **Mechanics (`sheet.ts`):** the sheet is a grid of 128 x 96 cells. The tear path cuts cell edges, with a little noise. A flood fill finds the separate pieces. Each piece is one mesh. A fringe shader draws fibres along each torn edge.
- **Bar:** Paper choice (Newsprint with grey text bars, Kraft, Tissue), Reset.
- **Keep apart:** Peel left the Lab. This toy tears; it peels no film.
- **Test:** a straight cut across the sheet makes two pieces.

### 16. Contraption (`contraption`, idea 386, working name)

Tom, 2026-12-06: "rube goldberg machine general too". Not the marble run: this is one long machine you start and follow.
This toy needs shaping with Tom first. Its session asks before it builds; this section then gets Tom's answers.

- **Action:** one push starts a long chain of gadgets across a room: a marble, dominoes, a lever, a pulley, a toy car, a cup that tips, a bell at the end.
- **Open questions for Tom:** how much you build and how much you watch; the scale (a desk or a whole room); the camera that follows the run; a run that can fail at a weak link.
- **Keep apart:** Domino Day is dominoes only. Marble run (section 13) is a wall you build. Trap room (idea 284) can be one gadget here.
- **Name:** "Rube Goldberg" is a trademark, so the toy needs its own name. Tom picks it.

