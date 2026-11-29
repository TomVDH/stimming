# Render assessment: Tornado alley and Gas giant dive

Status: assessment only (Tom asked, 2026-11-29: "a better deep assesment on how the performance, rendering and quality can be improved here"). Nothing here is built. Beans: `stimming-wudc` (Tornado alley), `stimming-1cs5` (Gas giant), `stimming-3p2g` (layer boxes).

## Verdict

1. Both toys pay for cloud by the pixel, and the pixel count is not under control. Quality High has no pixel cap, the cloud pass is a fixed share of the canvas, and the slow-frame ladder is coarse and one-way. Fix this first: it sets the cost on every machine.
2. Both toys rebuild a soft picture each frame and throw most of it away. The history blends at the same pixel with no reprojection, so the cloud pass cannot go smaller without going soft. A real temporal upsample gives the same sharpness at a quarter of the cost, or a sharper picture at today's cost.
3. Tornado alley has cheap faults to fix now: a jitter that covers one diagonal only, a funnel mode that does not compile, 10 full-screen draws of nothing, 144 MB held for vehicles that are not there.
4. We cannot rank the deeper levers without a bench that runs the same on the PC, the Mac and a phone. Tonight's timings on the Mac swung 2x, and one change shipped with a stall. Build the bench before the next lever.

## How to read the numbers

- The Mac (M3 Pro, in-app pane) shares its GPU with the other sessions' panes. Timings there swing 2x between runs. Tom, 2026-11-29: "it may not be the most useful measuring". Mac numbers below are rough.
- Tom's stored setup is heavier than the QA setup: quality High, wet glass on, tube funnels, lens 50 mm. The QA URL ran with `glass=0` and defaults.
- Counts hold on every machine: pixels, steps per ray, texture reads per step, draws per frame, bytes held. The ranking below uses counts first.
- An Apple GPU and a phone GPU draw in tiles. A full-screen blended draw loads and stores its whole target there. The RTX 3070 does not pay that. So the object passes cost about 17 ms on the Mac and about 0 on the PC (`stimming-2ftc`).

No live frame rate is given here. The free-loop readings of 2026-11-29 (68 to 82 ms for Tornado alley, 100 ms for a gas giant dive) were taken while the in-app pane was hidden. A hidden pane runs its page as a background page: frames come in bursts with gaps of about 1 s, so those readings are void. A later reading in the same state gave a median of 17 ms. Forced frames with a pixel read gave about 55 ms for Tornado alley at 1.8 MP with glass off; that method does not use the frame clock, but it still shares the GPU.

## Shared findings

### S1. The pixel count is not under control

- Quality High returns the screen's own pixel ratio, up to 3, with no pixel cap (`shared/stim.js:1179`). On a Retina pane both toys draw 3.4 MP. Standard caps at 1.8 MP (Tornado alley) or 2.4 MP (Gas giant).
- The cloud pass is a share of the canvas: 0.35 in Tornado alley, 0.5 or 0.35 in Gas giant. So its cost and its sharpness change 4x between Standard after a ladder step and High.
- The ladder (`shared/detail.js`) steps down after 2 s over 26.3 ms and never steps back up. Tornado alley has one rung; it drops the whole canvas to ratio 1 (Standard) or to the 1.8 MP cap (High). Objects, wires and the ground go soft with the storm.
- The gas giant feeds the ladder a frame time clamped to 50 ms (`gasgiant/main.js`, `frame()`). At 100 ms a frame the 4 s grace and the 2 s hold take about 12 s of real time.

Fix, in order:

1. Size the cloud pass by a pixel budget (for example 0.2 to 0.3 MP), not by a share of the canvas. The canvas keeps the screen's ratio, so the cabin, the poles and the ground stay crisp.
2. Let the budget follow the frame time: step down fast, step up slowly when there is room. Feed the watch the true frame time.
3. Give High a pixel cap for these two toys.

### S2. The history does not rebuild detail

- Both toys blend each new frame into the last at the same pixel. No reprojection, no neighbourhood clamp, no rejection (`tornado/funnel.js:1137`; `gasgiant/main.js`, `HIST_FS`).
- Tornado alley takes 35 % new each frame. That is a memory of about two frames: enough to calm grain, not enough to add detail above the 0.35 picture.
- The blend is per frame, not per second. At 15 fps a lightning flash tails for about 400 ms; at 60 fps for about 100 ms. The look changes with the machine.
- The gas giant takes almost all of the new frame while it dives or turns, so a dive shows the raw small march.

Fix: a temporal upsample. Each frame marches one pixel of each 2 x 2 block; the history holds the full picture; a clamp to the new frame's neighbours stops trails. Tornado alley's eye is still, so it needs no motion vectors for the deck. The gas giant can reproject a turn of the head exactly (rotation needs no depth). Make the blend a time constant, so 15 fps and 60 fps look the same.

### S3. No blocking call in the frame loop

`readPixels`, `getBufferSubData`, `getParameter`, `getError` and `finish` wait for the GPU. The box probe's `getBufferSubData` stalled Tornado alley 20 to 470 ms a time (`stimming-3p2g`). A loop change must be timed in the free loop, with Tom's stored settings.

### S4. A bench comes first

Built 2026-11-29: open `tornado/?bench` or `gasgiant/?bench`. It uses the default settings (stored ones are neither read nor written), draws 1.5 MP on every screen, holds the clock, forces each frame and waits it out with a one-pixel read, and prints a table to copy. A hidden tab and the screen's rate do not change it. First run on the M3 Pro: Tornado alley 42.6 ms, of which the storm draw 21.5, the object passes 14.5, the far-bake slice 10.6, the ground 3.7; the same run read 50.6 ms at its end, so that machine was busy. Gas giant: a dive at -20 km 22.7 ms, 17.2 without twisters; the full-size march 88.5.

The first plan, kept for the record:

One `?bench` mode per toy: a fixed scene, clock and seed; a fixed pixel count; stored Dev values ignored; each part switched by its own uniform, not by skipped draws; the free loop's frame interval over 5 s a part; a table on the page and on the clipboard. Tom runs it on the PC, the Mac and a phone. Each later lever then has a number on each machine.

## Tornado alley

### What a frame does

| Pass | Size | Work |
|---|---|---|
| Far-bake slice | 0.35 W, every eighth row | The deck past 14 to 16 km; one slice a frame |
| Storm march and post | 0.35 W | Up to 480 steps (tube). A deck sample reads the 64 cubed noise 8 to 39 times; each lit sample adds 2 full light taps; a tube step reads up to 42 times. Then 16 rain steps and 24 shaft steps on every pixel |
| Vehicles | W, 4x MSAA | 4 clears with no vehicle on the road |
| Ground and sky layer | W | 2 full-screen draws; the second draws nothing once the storm pass runs |
| 17 object passes and lamps | W | 35 full-screen blended draws; each object shader runs twice and keeps one of four outputs |
| Composite | W | 4 layers, the storm by bilinear read at 2.86x, a 56-ear loop on each ground pixel |
| Pane, bloom, final | W to W/32 | A full copy even with glass off; 9 bloom draws |

Memory at 1.8 MP: about 270 MB (vehicles 144, layers 58, scene and pane 29). At 3.4 MP: about 500 MB.

### Faults to fix now

| # | Fault | Where | Effect |
|---|---|---|---|
| F1 | The sub-pixel jitter covers one diagonal: 0.618 + 0.382 = 1, so y is always minus x | `tornado/main.js`, `funnelPass` | Edges along that diagonal got no antialiasing. Fixed 2026-11-29: the R2 sequence covers both axes |
| F2 | The Shells funnel does not compile: `uGod` is declared under `TUBE` only | `tornado/funnel.js:203`, `:1114` | Dev, Funnel, Shells showed no tornado ("'uGod' : undeclared identifier"). Fixed 2026-11-29: both programs declare it |
| F3 | `passStorm` draws a full screen of nothing once the storm pass runs | `tornado/main.js:1272` | One wasted draw and target switch a frame. Fixed 2026-11-29: the pass skips while the storm pass runs |
| F4 | Cars, debris and tree flights draw when none exist | 9 of the 35 object draws | About a quarter of the object cost on a tiled GPU. Fixed 2026-11-29: each pass skips with no car, no throw, no flight |
| F5 | Vehicle targets are allocated and cleared with no vehicle | `tornado/vdraw.js:414` | 144 MB held; 4 clears a frame. Fixed 2026-11-29: no target, clear or read without a live vehicle; an empty group reads as the blank |
| F6 | The pane pass copies the frame when glass is off | `shared/environment.js` | One full-screen copy a frame. Left: the runner serves other toys, and Tom's setup has glass on |
| F7 | The wires' sway noise runs before the height test | `tornado/line.js:364` | About 24 noise reads a pixel in each column over the line, twice. Not cheap: the height test needs the sway's own result, and a bound must cover fallen poles. Left for the bench |
| F8 | The near ears' gust runs before the screen test; under aspect 2.18 the loop draws nothing (proved from the ears' reach) | `tornado/main.js:1028` | Up to 56 gusts on each ground pixel. Fixed 2026-11-29: under aspect 2.18 no ear can clear the road's gap, so the loop returns at once; over it the screen test runs first. The ears draw for almost no viewer: a question for Tom |

F1 and F2 change the picture a little (cleaner edges; Shells works again). F3 to F8 do not. F3 and F4 use a new `on` rule in `shared/environment.js` (`stimming-oasg`): skips on and off match pixel for pixel.

### Levers, ranked by work saved

| # | Lever | Saves | Look risk | Size |
|---|---|---|---|---|
| L1 | Storm pass on a pixel budget that follows the frame time (S1) | Sets the storm's cost on every machine; at High about half of today's storm pixels | None at the same budget | Small |
| L2 | Temporal upsample of the storm, 2 x 2 (S2) | Up to 4x fewer march pixels a frame at the same sharpness | Funnel edges in motion need the clamp; Tom judges | Medium |
| L3 | Bake the tube funnel's volume, as the gas giant bakes its twister walls | A tube step falls from up to 42 reads to a few. Matters most at 50 mm and near funnels | The tube's look must match; Tom judges | Medium to large |
| L4 | A sun-shadow map of the deck in place of the two light taps | The taps were 19 % of the frame on the PC | Light shifts a little at the map's scale | Medium |
| L5 | Skip empty passes; find each pass's box with occlusion queries (no read-back) | About 12 of 17 ms on the Mac and on phones; about 0 on the PC | None | Medium |
| L6 | The cloud floor map (`stimming-fg1a`) | 8 to 12 % of the frame | None if the bound holds | Medium |
| L7 | Far-bake slice every second frame | About 5 ms on the Mac (noisy) | Far breaks drift at half the rate | Tiny |

### Picture quality

1. Storm against objects. The storm is a 0.35 picture read bilinear at 2.86x, next to full-size poles and wires. After a ladder step on a 2x screen one storm texel covers about 6 screen pixels. Fixes: L1 keeps the canvas at full ratio; L2 rebuilds detail; a sharper read (Catmull-Rom, then a light sharpen) costs under 1 ms.
2. Trails. A steered funnel, and the whole storm in the Rise, lag the ground by about two frames. The clamp in S2 stops it.
3. Sorting is by column, not by depth. A far object in a funnel's column goes under the rain and the deck at any height; bilinear storm alpha bleeds about 3 pixels over the horizon. The march already keeps each pixel's opaque distance (`fun.M`); the composite can read it and sort by pixel.
4. Grain. The march uses a white hash per pixel. A small blue-noise tile (64 KB) gives a finer grain that the history clears faster. The far bake takes one sample a pixel with no history; it can boil.
5. Pacing. At 12 to 20 fps the storm's motion steps. A steady 30 looks better than a rate that swings. A frame cap belongs with L1.

## Gas giant dive

### What a frame does

Sizes at 1,512 x 1,128 (Standard). High on a Retina pane doubles the pixels.

| Pass | Size | Work |
|---|---|---|
| Map | 1,024 squared, at most 30 Hz | About 78 noise calls a pixel, at every depth; only the ammonia and water decks read it |
| March (zone program) | 0.5 W still, 0.35 W moving, 0.34 W at rung 2 | A clear ray takes about 129 steps to the 1,600 km horizon. Each `dens()` call reads 5 to 14 textures; a lit sample 26 to 50 with its 4 light taps |
| Far-bake strip | 1,280 x 160 of a cube face | 2 draws a frame for a new bake, 1 while it rolls; 1.5x the steps |
| History, composite, cabin, final | W each | The cabin's near fog always runs: 16 steps of 3 volume reads |
| Bokeh | W/2 | 48 taps a pixel, every frame; the cabin reads it only under pane fog |
| Bloom | 9 draws | Runs at every depth; below about -158 km only a flash can pass its threshold |

Memory: about 309 MiB at Standard. The two far-bake cube pairs are 187.5 MiB (61 %), made on the first frame. Cards 32.5, history and scene targets 52.

### Where the work is

1. Empty steps in the voids. A sample that finds no cloud still pays 16 to 23 texture reads: `dens()` runs the ceiling's break test and the storm test at any height (`gasgiant/clouds.js:633`, `:642`), then the clear-gas branch adds the god-ray test. A horizon ray takes about 129 such steps. This is why half the steps saved 2 ms and the light volume saved little: the cost is in the empty air.
2. A still eye never rests. While the capsule hangs, one far strip of 204,800 pixels bakes every frame, then the cross-fade runs, then the next roll starts.
3. Each press moves the eye. `pointerdown` sets the fall speed to 0.4 (`gasgiant/main.js:856`), so a look drag sinks the capsule about 0.35 km, runs the march at dive size, drops the bake and forces a 72-frame rebuild.
4. Dead work: the map bakes at every depth; the bokeh pass runs with no fog on the pane; bloom runs where nothing can bloom; the wall texture (6 MiB) stays after the cards replace it.

### Levers, ranked by work saved

| # | Lever | Saves | Look risk | Size |
|---|---|---|---|---|
| G1 | Cheap empty steps: test the height band first, so a sample far from a ceiling, a floor and a storm cell skips its reads | The largest share of a void frame; about 129 steps a far ray fall from 16 to 23 reads to a few | None if the bounds hold | Medium |
| G2 | March on a pixel budget that follows the frame time (S1) | At High about half the march pixels | None at the same budget | Small |
| G3 | A press must not move the eye; only a hold dives | No dive-size march and no rebuild on each look | The first-frame tip toward the fall goes, or moves to the hold | Tiny |
| G4 | Skip dead passes: map below the water deck, bokeh with clear glass, bloom in the dark | A 1,024 squared noise pass, 20 M bokeh taps, 13 M bloom taps a frame | None | Small |
| G5 | Reproject the history on a turn of the head (S2) | Lets the march stay small while the eye turns | Tom judges the turn | Medium |
| G6 | Roll the far bake slower while still (one strip every second or third frame) | About a third of a still frame's march work | The baked clouds drift in coarser steps | Tiny |
| G7 | Smaller far cubes: 1,024 a face, or one RGBA16F pair with depth in alpha | 60 to 90 MiB | A little softer far field | Small |

### Picture quality

1. The dive is soft and smears. The march runs at 0.35, the history takes about 20 % new a frame at 60 fps, and nothing reprojects. A cloud 25 km off smears about 12 pixels in a dive. G5 and a per-second blend fix the turn; the dive needs the march's own depth to reproject.
2. Baked and live parts join hard. The near march stops at 25 km with no feather. The bake holds no flash light, so lightning past 25 km goes dark when the eye is still. A twister crosses the 60 km limit between a marched body and a card with no fade.
3. Leftover light. Where a ray runs out of steps or leaves a zone's floor, the composite's sky shows through: a fixed teal that the depth's light does not scale. Gaps in the last deck would glow.
4. Blocky near cloud. The noise volume is 64 cubed; outside the ammonia deck its finest shape is 270 m a texel. The S tier leaves room for a 128 cubed volume (8 MiB) or a second fine volume.
5. Grain. A flash sets the history to 60 % new, so the grain returns with each flash. Far god rays step 12 km at 300 km past rifts 2 to 8 km wide.

## Order of work

1. Tornado alley's faults F1 to F5 and F8 (Tom, 2026-11-29: "fix the cheap Tornado faults now").
2. The bench (S4), on both toys.
3. The pixel budget (S1): L1 and G2.
4. Gas giant G3, G4, G1.
5. Tornado alley L5, L3, L4, with the bench's numbers.
6. The temporal upsample (S2): L2 and G5.
