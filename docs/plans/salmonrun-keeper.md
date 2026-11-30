# Salmon run: a stream keeper's year

Status: superseded on 2026-11-29 by the still weir view (bean `stimming-3ueq`); the keeper game was built, then deleted · Bean: `stimming-re1y` · Toy doc: [salmonrun.md](../toys/salmonrun.md)

## Intent

Salmon run gets a frame: a camera plan, a play and a lesson (Tom, 2026-11-29).
You look after one coastal BC creek through one year at a time. You place logs, boulders and spawning gravel. The real flow solve answers. The salmon run uses what you built, or fails to.
The lesson comes from what you see, never from text on the page: structure makes pools, pools and clean gravel make redds, redds make fry, fry make next year's run.

## Tom's decisions

| Point | Choice (2026-11-29) |
|---|---|
| Frame | Stream keeper + seasons |
| Camera | Moves with the story: a set shot per moment or phase, smooth moves between |
| Time and goal | The year runs itself (6 to 10 minutes), a skip to the next season, a quiet tally; no score, no win screen |
| Placing | Edit the live creek bed: place anywhere; the flow solve and the fine fluid answer at once |
| Salmon | Too stiff and even; shape and colour weak; too many and too alike; not seen enough. All four get fixed. |
| Hatchery | Raised by Tom, not picked for this frame; a possible later layer |

Earlier choices that stand: coastal rainforest creek, tannin water, chum and pink, a real 2D shallow-water solve, a rare bear, day and weather, statement piece, three.js 0.170 in TypeScript, series Vistas.

## Goals

- One year on one creek reads clearly from the pictures alone.
- Your placements change the flow you can see, the places the fish hold and the places they spawn.
- The tally shows the run's answer to your work: next year's return grows or shrinks.
- Salmon look and move like spawning chum and pink: loose groups, jostling, darting, digging, then spent and dying.

## Non-goals

- No hatchery in this frame.
- No real-world data, maps or species list beyond chum and pink.
- No sound until Tom names a layer.

## Anti-goals

- Explainer copy, tutorials or captions on the page (memory: keep it to the essence).
- A score, a win or lose screen, a timer that pressures you.
- A cartoon or neon look; it stays a real-material diorama (memory: less neon, better graphics).
- Fish that move faster or jerkier than real (memory: slow, heavy motion).

## Constraints

- Code standards: `docs/standards/code.md`. One WebGL context; muted by default; idle pages do no per-frame work; reduced motion respected.
- Size budget: statement piece, up to 7.5 to 10 MB; procedural assets only.
- Commits through `tools/commit.sh`; QA in the in-app pane on port 8000 only.
- One visual change per stage; Tom judges each live, in motion.
- The sleep rule stands: the year pauses while the page sleeps (Tom, 2026-11-29).

## Approaches

| Approach | Trade | Result |
|---|---|---|
| Edit the live creek bed | Place anywhere; real answers; each edit rebuilds part of the bed texture and the ground mesh | Picked by Tom |
| Fixed slots with baked flows | Instant and predictable; little freedom; wastes the live solver | Not picked |

## The year

The year runs on its own. A skip control jumps to the start of the next season. Durations are the builder's to tune; these are the start values.

| Season | Length | Flow (m³/s) | What happens | Camera |
|---|---|---|---|---|
| Late summer | 2 min, or until skip | 0.6, steady | Low water. The work season: place logs, boulders, gravel. A few early fish hold in pools. | Plan view, near top-down, over the reach |
| Fall | 2.5 min | 1.5 to 3, rain pulses | The run arrives from downstream. Fish hold, push, leap the steps, pair up, dig redds, spawn, then go spent and die. | Bank shots that follow the run; a low cut at a leaping step |
| Winter | 1.5 min | Floods to 7 (lower if it leaves the banks), then 3 | Floods test the work. Fast water over gravel scours it; redds there are lost. Carcasses wash down. | High wide shot in rain and mist |
| Spring | 2 min | 1.5 | Fry come up from surviving redds, hold in the slow edges, then leave as smolts. | Underwater shot at the gravel, then low over the shallows |

Then the next late summer starts. The fall run size comes from the last spring's smolts (see Tally).

Light comes from `shared/daytime.js` (`dayAt`), set by the season, not the device clock. Rain comes from `shared/weather.js` (`weather(k)`) and raises the flow through the schedule.

## Placing

Placing works in late summer only (builder's call). Each year gives a small budget, so choices matter.

| Piece | Budget a year | Gesture | Effect on the bed |
|---|---|---|---|
| Log | 3 | Drag to place, a second drag to turn | A raised solid band across part of the channel; a scour pool forms below it |
| Boulder | 6 | Tap | A round bump; an eddy and a holding spot behind it |
| Gravel | 20 m² | Drag to paint | Marks cells as spawning gravel; a small rise; a paler bed colour |

- An edit writes the CPU bed arrays (`bed.z`, a new gravel flag), the bed texture, and the ground mesh vertices and normals in the touched strip.
- The solve and the fine fluid answer on their own; nothing is pre-baked.
- A piece can be picked up again in the same summer.
- Existing step logs and boulders stay and cannot be moved.

## Salmon

### Look

- Chum males: olive back, bold maroon and green calico bars, a hooked kype jaw and big teeth.
- Chum females: duller, a dark horizontal band.
- Pink males: a tall hump, a kype, a dark back with large oval spots, a rosy flank.
- Pink females: no hump, silver-grey with spots.
- Fins that show: dorsal, pectoral, pelvic, anal, a forked tail.
- Spent fish: faded, white fungus patches, frayed tails.
- Backs and dorsal fins break the surface in water under about 25 cm.

### Count and grouping

- Fewer fish than now: the run size comes from the tally, from about 40 to about 160.
- Loose groups that form in pools and behind boulders, not rows.

### Behaviour

| State | Does |
|---|---|
| Hold | Keeps station in a pool or behind cover; small yaw, nose up and down, fin sculls; jostles with neighbours |
| Push | Moves up in bursts from one holding spot to the next, rests between |
| Leap | At a step, as now |
| Pair | A female picks a redd site; one or two males follow and chase rivals off |
| Dig | The female turns on her side and beats her tail; gravel lifts in a small plume; a pale oval forms on the bed |
| Spawn | Female and male side by side, mouths open, a short shiver |
| Spent | Weak, drifts back, holds in slack water near the edge, dies |
| Carcass | Lies on the bed or a bar; may wash downstream in a flood; the bear takes some into the forest |

Redd site test: gravel flag set, depth 15 to 50 cm, depth-averaged speed 0.3 to 0.8 m/s, not already taken.

## Eggs, flood, fry

- Each redd holds a number of eggs (chum about 2500).
- In winter, a redd is lost when the depth-averaged speed over it passes 1.5 m/s for more than a few seconds. Its pale oval washes out.
- In spring, each surviving redd releases fry: a few dozen visible fry stand in for the count.

## Tally

A small field-notebook card. It shows numbers, not words of advice.

| Line | Value |
|---|---|
| Run | Fish that arrived this fall |
| Redds | Redds dug |
| Through winter | Redds that survived |
| Fry | Fry that came up in spring |
| Next run | Fry times a marine survival of about 1.5 %, clamped to 40 to 160 |

The year number shows. Nothing else.

## Camera

- A director holds one shot per season phase and eases between them over 3 to 4 s.
- Shots: summer plan view; fall bank follow (tracks the densest group); fall leap cut (low, at a step, when a leap starts, at most once a minute); winter high wide; spring underwater at the gravel, then low over the shallows.
- Reduced motion: cuts instead of moves.
- Dev rows under `?dev`: pick a shot, then edit its eye, look and lens, with Copy (memory: scene camera in Dev).
- The underwater shot needs the water drawn from below (a new path: the surface seen from under, tannin fog). This is the biggest new render piece.

## Interaction summary

| Gesture | Season | Does |
|---|---|---|
| Choose a piece, then tap or drag | Summer | Place log, boulder or gravel |
| Tap a placed piece | Summer | Pick it up |
| Tap the water | Any | A ripple; fish nearby startle |
| Skip | Any | Jump to the next season |

Bar v3 slots (builder's call within Bar v3 rules): the choice holds Log, Boulder, Gravel; one action is Skip.

## Stages

Each stage is one visual change, judged live before the next.

| # | Stage | New |
|---|---|---|
| 5 | Year clock | Seasons, the flow schedule, daytime and rain, Skip; no camera moves yet |
| 6 | Camera director | Season shots, eased moves, Dev rows per shot |
| 7 | Placing | Log, boulder, gravel tools; live bed edits; pick up |
| 8 | Salmon look | New bodies and colours, sexes, kype and hump, spent look, surface-breaking backs |
| 9 | Salmon behaviour | Fewer fish, groups, holding motion, pairing, digging, spawning, spent, carcasses |
| 10 | Eggs, flood, fry | Redd ovals, winter scour, fry and smolts, the tally card |
| 11 | Underwater shot | The surface from below, the gravel close up |
| 12 | Bear | Walks in at fall, takes a carcass to the forest |
| 13 | Finish | Access fields, reduced motion, phone layouts, size and frame-rate checks |

## Left to the builder

- Exact durations, flows, budgets and thresholds, within the ranges above.
- The tally card's look, within DESIGN.md.
- How the director picks the group to follow.
- Mesh detail and shader tricks for fish, redds, fry and carcasses.

## Settled after the builder check

Tom's answers, 2026-11-29:

| Question | Answer |
|---|---|
| Sleep against a year that runs itself | The standard stands. After 60 s with no input the creek eases to a stop and the year pauses with it; a touch resumes it. |
| Carry over between visits | Fresh each visit. Each load starts year one on the stock creek; localStorage keeps settings only. |
| Words on the tally card | Five one-word labels and numbers: Run, Redds, Winter, Fry, Next. No sentences. |

The builder's calls (Claude), open to Tom's correction:

| Question | Call | Why |
|---|---|---|
| Do pieces stay over the years? | Logs and boulders stay. Gravel that winter floods scour away is gone, with its redds. Caps on the whole creek: 9 logs, 18 boulders. | Floods then keep gravel work worth redoing, and the bed cannot fill up. |
| Day clock | The year's own clock, not the device clock. Each season holds one light: late summer afternoon, fall overcast morning, winter rain at dusk, spring morning. | Every shot reads at any office hour. |
| Flood peak | Start at 7 m³/s. If the water reaches the grid's side walls or the ferns, lower the peak until it stays in the banks. The banks do not change. | The approved bank look stays as it is. |

## Amendment: salmon dioramas, for BYY

Tom, 2026-11-29, before stage 13: "It's information about the salmon -- and every step should be an atmospheric diorama for it -- this is dedicated to BYY."

| Point | Tom's choice |
|---|---|
| Purpose | Information about the salmon; every step an atmospheric diorama |
| Information | A field-guide card per step |
| Keeper game | Kept as it is: the year, placing, the tally |
| Dedication | "a small carved line on the step log, for BYY" |

### Steps

The year holds eight steps. Each step is a held diorama: its own shot, light and weather, and its own field-guide card. The seasons, the flow, the run and the keeper game run as built.

| # | Step | When | Shot |
|---|---|---|---|
| 1 | The creek in summer | Summer | Plan view (the keeper's work season) |
| 2 | Home from the sea | Fall, first quarter | Low at the foot of the reach, the run coming in |
| 3 | The run | Fall, to half | Bank follow; the leap cut |
| 4 | Spawning | Fall, to 85 % | Close on a digging female and her males |
| 5 | Death feeds the forest | Fall, last 15 % | Bank, the carcasses and the bear |
| 6 | Eggs in the gravel | Winter | High wide over the flood |
| 7 | Alevins and fry | Spring, first half | Under the water at a live redd |
| 8 | Out to sea | Spring, second half | Low over the shallows, smolts drifting down |

### The field-guide card

Bottom left, above the bar, in the tally card's style. A step name and three or four short facts with numbers. It fades in at each step and stays while the step lasts. The facts are true for BC chum and pink salmon; each fact carries its source in the toy doc.

### The carved line

"for BYY", cut into the bark on the top of the lower step log, near its bank end, out of the water. Small letters, about 6 cm high, as a knife would cut them: pale wood in the cut, a dark edge. It shows in the plan view and up close; nothing points to it.

### Order

Each is one visual change, judged live: the carved line; the steps and their shots; the field-guide card; then the look debt (water, light, pieces).
