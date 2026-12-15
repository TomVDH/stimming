# Toy pre-load audit

Status: draft, 2026-12-14 · bean `stimming-orbp` · `toyLoad()` is built in `shared/stim.ts` (`stimming-ptuz`); Star Chart uses it (`stimming-jhy7`)

Tom, 2026-12-14: "spin up a new session that looks at all toys that need more graceful or clean, standardized pre-loading".

This is an audit and a proposal. It changes no code. Every fix is Tom's call.

## Method and limits

- Code was read; no page was run. No load time here is measured. "Long task" means code with no `await` in it.
- Every toy in `toys.json` was swept by script for its `ready` expression, its `stage()` calls, its loaders and its failure code.
- The S tier, the A tier, every WebGPU toy and every final-slate toy were read by hand around those lines (54 toys). The main line references were checked a second time.
- The rest of the main shelf was checked at its intro call and its first-frame call only.
- Lab toys outside Slate and archived toys were swept by script only.
- To measure: `tools/loadtime.mjs` gives the first-frame time per toy. It launches a browser, so Tom runs it.

## The standard path today

A standard exists. It is made of parts, and each toy assembles them by hand.

| Part | Where | What it does |
|---|---|---|
| The intro is the preloader | `shared/intro.ts:1315` | It covers the stage and lifts when the toy's `ready` promise resolves. |
| `pageReady(cap = 6000)` | `shared/stim.ts:544` | Page load, fonts, and the first frame or the cap in ms. |
| `stage(name, part)` | `shared/stim.ts:503` | `libs` 0.3, `build` 0.5, `first-frame` 0.95 on the load line. `first-frame` resolves `firstFrame`. |
| `buildSteps(n, notes)` | `shared/stim.ts:526` | Real progress and a named note per step. |
| `idle()` | `shared/stim.ts:541` | Yields the main thread between build steps. |
| `later(fn)` | `shared/stim.ts:549` | Runs extras after the first frame, in idle time. |
| `loadWatch(id, canvas)` | `shared/loadwatch.js` | Opt-in. A visible step with seconds, and a stored step if the load kills the tab. |
| `startRenderer`, `visibleDeadline`, `canWebGPU` | `shared/backend.ts` | WebGPURenderer start with a deadline in drawn frames and a WebGL2 retry. |
| `linked()`, `onContextLoss` | `shared/gl.js:145`, `:298` | Raw WebGL2: a link that polls and yields; context loss and restore. |
| The `.fail` line | `docs/standards/code.md`, Errors | "Any boot failure shows the stage's `.fail` line. Never a blank stage or a stuck intro." |

What the standard does not give:

- No single call. A toy writes `playIntro({ ready: pageReady(n) })`, its own `stage()` marks, its own `try`, its own fail function.
- No shared failure function. Each toy shows `.fail` its own way. Many forget to release the intro.
- No rule for the cap. Caps in use: 6000, 8000, 9000, 12000, 14000, 15000 and 120000 ms.
- No rule for what "first frame" means. Some toys mark it before any draw.
- No rule for a build that happens after the intro (a second view, a first pick).
- Once `intro()` runs, the CSS failsafe is off (`shared/intro.css:28`). A `ready` that never resolves holds the intro for good.

The reference toys for a correct load: `deepvent` (raw WebGL2), `albedo` and `fakecash` (three.js), `cauldron` (WebGPU), `observatory` (failure path, `observatory/src/setup.ts:82-136`).

## Patterns

Each row is one fault. A toy can be in several rows.

| # | Pattern | Toys | Where | What the visitor sees |
|---|---|---|---|---|
| 1 | A failed boot shows `.fail` but never marks the first frame. | starchart, deepfield, broodsnijder, tarpwrap, scope, fruit, kaleido, pool, eyes, magnet, lava, neon, rain, waterwheel, rosewindow, opal, prism, tvtree, pendulum, morpher, balloons, putty | `starchart/src/main.ts:2379`, `deepfield/src/main.ts:412`, `broodsnijder/src/main.ts:3458`, `tarpwrap/main.js:1266`, `scope/src/main.ts:103`, `fruit/src/main.ts:1355`, `pool/src/main.ts:2567` | The intro stays over the fail line for the whole cap: 6 s, or 15 s on Star Chart and Deep Field. |
| 2 | A failed boot shows nothing. | pop, galaxy, fire, spark, ink, washer, windtunnel, carwash, trainride, benelux, window | pop has no `.fail` element; `galaxy/index.html:2104`, `fire/src/main.ts:1324` (log only); `spark/src/main.ts:1906`; `ink/src/main.ts:1081`; `washer/index.html:3081`, `windtunnel/src/main.ts:533` (uncaught link error); `trainride/src/route/load.ts:179`; `window/src/main.ts:368` | The intro waits for the cap, then lifts on a blank stage. No line says why. |
| 3 | The first frame is marked before the picture is drawn. | starchart, ramen, ink, deepfield | `starchart/src/main.ts:2368` with `starchart/src/gpu/render.ts:51-63`; `ramen/src/main.ts:149`; `ink/src/main.ts:1072`; `deepfield/src/main.ts:407` | Star Chart: the intro lifts on a canvas that has drawn nothing, until two background compiles end. Ramen: the scene compiles in the frame the intro lifts on. |
| 4 | The first draw runs before `compileAsync`, so the compile is synchronous. | broodsnijder, fruit | `broodsnijder/src/main.ts:3450-3451`, `fruit/src/main.ts:1346-1347` | One long freeze behind the intro. The intro's motion and the drawn cursor stop. |
| 5 | Many programs link one after another, each a blocking status read. | windtunnel (18), washer (8), turing (8), scope (7), putty (5) | `windtunnel/src/main.ts:533-536`, `washer/index.html:3081-3083`, `turing/src/main.ts:482`, `scope/src/main.ts:1985-2006`, `putty/src/main.ts:476` | The same freeze. `shared/gl.js` `linked()` avoids it. |
| 6 | The whole build is one task with no yield and no steps. | fireworks, frietkot, pop, trainride, benelux, turing, putty; part of the build in tornado, gasgiant, tvtree, wires | `fireworks/src/main.ts:72-3678`, `frietkot/src/main.ts:149-3835`, `pop/index.html:1592-2177`, `trainride/src/route/load.ts:51-162`, `tornado/src/main.ts:1757-2475`, `gasgiant/src/main.ts:359-367`, `wires/main.js:1675` | The load line sits still, then jumps. On a slow machine the intro freezes. |
| 7 | Post passes are outside the awaited compile. | fireworks, frietkot, tablecloth | `fireworks/src/main.ts:3167`, `frietkot/src/main.ts:3182-3220`, `tablecloth/src/scene.ts:773` | A synchronous compile in the first draw, behind the intro. |
| 8 | Assets load without an await and pop in. | planetarium, observatory, deepfield, washer, rain, beer | `planetarium/src/world/io.ts:128`, `jupiter.ts:71`, `neptune.ts:26`, `titan.ts:31`, `venus.ts:91`, `:127`; `observatory/src/setup.ts:145`; `deepfield/src/main.ts:122-133`, `deepfield/src/objects/web.ts:128`; `washer/index.html:4290`; `shared/film-gl.ts:250`; `beer/src/scene/decals.ts:213` | A flat world, then its map. An empty sky that fills. A hidden galaxy that appears. Gulls that appear. |
| 9 | A second stage builds on first use, with no wait state. | prism (Waves), window (full sky), tablecloth (fire), fruit (each fruit, each cut), washer (each surface kind), windtunnel (each shape), fireworks (the other place), jethover (bombers), tvtree (loop-back egg), tornado (funnel), pop (material tray), cauldron and ramen (each thing kind) | `prism/src/main.ts:2725-2744` with `shared/photon2d.ts:224-240`; `window/src/main.ts:2142-2160`; `tablecloth/src/fire.ts:316-410`; `fruit/src/main.ts:353`, `:1094`; `washer/index.html:4312`; `windtunnel/src/main.ts:676`; `fireworks/src/main.ts:3425`; `jethover/main.js:519`; `tornado/src/main.ts:1714` | A freeze in the middle of play. Window seat shows a simpler sky for up to about 30 s, then a fade. Prism's Waves view stalls a frame, then builds from black with no word. |
| 10 | The cap is shorter than the load it guards, or far longer. | benelux (9.2 MB against 6 s), jethover, catapult, tvtree, balloons, frietkot (6 s against a model or a long compile); tornado (120 s) | `trainride/src/setup.ts:14`, `jethover/main.js:332`, `catapult/src/main.ts:84`, `tornado/src/main.ts:67` | Short: the intro lifts on a stage that is not ready. Long: a hung compile holds the intro for two minutes. |
| 11 | `renderer.init()` or `compileAsync` has no deadline. | galaxy, fire, ink, spark, jethover, catapult (init); tarpwrap, launch, fakecash, windfarm (compile); beer (a wall-clock timer, not drawn frames) | `galaxy/index.html:416`, `fire/src/main.ts:308`, `ink/src/main.ts:280`, `spark/src/main.ts:114`, `beer/src/main.ts:627` | A hang lifts the intro at the cap on a blank stage. A hidden tab can trip Beer's timer. |
| 12 | A private copy of `shared/backend.ts`, or no helper. | planetarium, deepfield, cauldron, ramen, beer (copies); galaxy, fire, ink, spark, catapult, jethover (none) | `planetarium/src/backend.ts`, `deepfield/src/backend.ts`, `cauldron/src/backend.ts`, `ramen/src/backend.ts`, `beer/src/backend.ts` | Nothing by itself. Only Star Chart uses the shared module, so each toy starts and fails in its own way. |
| 13 | A private `ready`, written before `pageReady`. | No cap: beer, lichtenberg, motorway, nvg, viaduct. Own race: oilslick, foil, subway, glow, windfarm. Page and font only: marble, plasma, snow, harmono, dandelion. | `beer/src/main.ts:157`, `lichtenberg/src/main.ts:56`, `motorway/src/main.ts:79`, `nvg/src/main.ts:29`, `oilslick/src/main.ts:20`, `windfarm/src/main.ts:16-21`, `marble/index.html:57` | No cap: one missed path holds the intro for good. Page and font only: the intro can lift before the toy has drawn. None of these feeds the load line. |
| 14 | No `stage('libs')`, or no steps on a heavy load. | No `libs`: cauldron, spark, washer, windtunnel, carwash, wires, observatory, deepfield, beer, ramen and more. Heavy with no steps: planetarium, trainride, benelux, fireworks, frietkot, broodsnijder, jethover, catapult, spark, ink. | `planetarium/src/setup.ts:5-11`, `trainride/src/setup.ts:15` | The load line holds one point for the whole load. |
| 15 | Two load texts at once. | tornado; gasgiant and tarpwrap when a step passes 1.5 s | `tornado/src/main.ts:65`, `:1547` | The intro's note and a second counting note above it. |

Three things are right across the shelf and should stay:

- Sound never loads before the first frame. Audio files come with the first sound or through `later()`.
- 53 three.js toys on the main shelf and Slate call `compileAsync`. 15 raw WebGL2 toys use the parallel-compile poll.
- Most raw WebGL2 toys draw one finished frame (`gl.finish()`) before the mark, so shader work stays behind the intro.

## The link to the cursor

The drawn cursor (`shared/cursor.js`, `stimming-auhu`) waits for page load and 20 short frames. Patterns 4, 5, 6 and 7 are the long tasks that delay those frames. Pattern 9 is the same freeze after the intro, where the drawn cursor lags and the system cursor returns. A toy that loads by the contract below gives the cursor short frames from the start.

## Proposed contract

A proposal only. It is one change in `shared/stim.ts`, so it needs its own bean and Tom's yes, a worktree and a PR. One reference toy proves it. Each toy adopts it in its own bean. It is never rolled across all toys.

Nothing like it exists yet: `docs/standards/shared-fx.md` covers effects, and `git log` shows only the parts in the table above.

One call replaces the hand assembly:

```ts
const load = toyLoad({ id, steps: ['Reading the route', 'Compiling the view', 'Drawing the first frame'] });
// ...
load.step();          // one build step ends; the next note shows
await load.breathe(); // yields the main thread
load.ready();         // the picture is on the screen
load.fail(err);       // one failure path
load.extras(fn);      // after the first frame, in idle time
load.busy(promise);   // a build during play
```

The rules it holds:

1. **One ready.** `toyLoad` starts the intro itself with the shell's own `ready`. No toy writes a `ready` promise.
2. **Ready means a picture.** A toy calls `load.ready()` after one drawn, finished frame with its shaders compiled: `compileAsync` or `linked()` first, then the draw, then `finish()` or one more frame. Assets the first picture needs are awaited before it.
3. **No long task.** A build yields between steps. A compile is asynchronous and comes before the first draw. A raw WebGL2 toy links through `linked()`.
4. **One failure path.** `load.fail(err)` shows `.fail`, hides the controls, logs, and releases the intro at once. Until `ready`, the shell sends every uncaught error and rejection there, as Observatory does now. A toy with no `.fail` element gets one from the shell.
5. **A stall timer, not a cap.** The intro holds while steps advance. It lifts with the fail line when no step ends for a fixed time. This replaces the seven caps in use. Time in a hidden tab does not count.
6. **Steps are real.** A load over the 10-frame grace names its steps. `stage('libs')` and the notes come from the one call. `loadWatch` stays opt-in for a load that can kill the tab, and its text goes into the intro's note, never a second line.
7. **Late work is declared.** Extras go through `load.extras()`. A build during play (a view, a mode, a first pick) goes through `load.busy()`: the stage takes the CSS `progress` cursor, which the Signal Stim cursor already draws as its loading state. A second stage that the toy can predict compiles in idle time after the intro.
8. **WebGPU starts one way.** Every WebGPURenderer toy starts through `shared/backend.ts`. A toy with no WebGL2 version and no `navigator.gpu` shows its still and one line (`docs/standards/code.md`, Builds).

How it fits the hard rules:

- Idle pages do no per-frame work: the contract uses promises and timers only. It adds no loop.
- Reduced motion: the intro already shows a still line and "Loading" (`shared/AGENTS.md`, Intro). The contract changes no motion.
- Sound stays muted by default: no audio file loads before the first sound or `load.extras()`.
- No new library. No change to the intro's look. A toy's look and behaviour do not change; only when the intro lifts and what a failure shows.

Open points for Tom:

- The stall time (a first guess: 6 s without a step).
- Whether the progress cursor is enough for a build during play, or a nudge line is wanted for a long one (Window seat's sky, Prism's Waves).
- The reference toy. By rule 13 it is a main-shelf S or A toy. Star Chart is the candidate: it already uses `shared/backend.ts` and `buildSteps`, and it has the worst fault.

## Ranked list

Size: small is under an hour in one file; medium is a part of the load reordered or split; large is a rebuild of the load. No toy needs large.

Final-slate toys are locked for look and behaviour. They are listed apart and need Tom's word before any change.

### S tier

| Rank | Toy | Size | Reason |
|---|---|---|---|
| 1 | `starchart` | medium | On the default TSL path the first frame is marked before the sky and final shaders exist (3). A failed boot holds the intro 15 s (1). Four of its six load steps end at once on TSL (`main.ts:2329`). |
| 2 | `trainride`, `benelux` | medium | One fix for both: Border Run loads Train Ride's bundle (`benelux/index.html:106`). The route decode has no steps and no yield (6). A failed route file gives a blank stage (2). 9.2 MB against a 6 s cap (10). |
| 3 | `tornado` | medium | A 120 s cap (10). Two load texts (15). A long task after the compile (6). The funnel links after the first frame (9). |
| 4 | `window` | medium | A simpler sky for up to about 30 s, then a fade (9). A failed van map gives a blank stage (2). |
| 5 | `broodsnijder` | small | The first draw runs before `compileAsync` (4). The catch does not release the intro (1). No steps (14). |
| 6 | `beer` | small | A private `ready` with no cap and no `stage()` (13). A wall-clock init timer (11). A private backend copy (12). Label art pops in (8). |
| 7 | `planetarium` | small | Five maps and three flow solvers land after the intro (8). No steps on a long load (14). A private backend copy (12). |
| 8 | `deepfield` | small | A failed boot holds the intro 15 s (1). The dust worker has no error path; the first galaxy appears late (8). Bean `stimming-3ijp` is open on its load errors. |
| 9 | `observatory` | small | The star catalog is not awaited (8). The close-up dome models build in long tasks after the intro (9). Its failure path is the reference. |
| 10 | `scope` | small | Seven blocking links (5). The fail path does not release the intro (1). |
| 11 | `carwash` | small | A link error gives a blank stage (2). |
| 12 | `tarpwrap` | small | The catch does not release the intro (1). No compile deadline (11). |
| 13 | `gasgiant` | small | The swirl and volume bakes are one task (6). |
| 14 | `jethover` (Slate) | small | A 6 s cap against two models and a compile (10). No init deadline (11). A bomber switch has no wait state (9). |
| 15 | `windfarm` (Slate) | small | A private `ready`; no `stage()` calls (13). |
| 16 | `launch` (Lab) | small | No steps, no compile deadline (11). |
| | `cauldron`, `railgun`, `flarestack`, `fakecash`, `albedo` | ok | Nothing to fix. Cauldron keeps a private backend copy (12). |

### A tier

| Rank | Toy | Size | Reason |
|---|---|---|---|
| 1 | `fireworks` | medium | One 3,600-line task (6). Post passes compile in the first draw (7). The other place builds under a black veil (9). |
| 2 | `washer` | medium | Eight blocking links before the steps start (5). A link error gives a blank stage (2). Each surface kind links on first pick (9). |
| 3 | `windtunnel` | medium | Eighteen blocking links (5). A link error gives a blank stage (2). Each shape bakes on first pick (9). |
| 4 | `fruit` | medium | The first draw runs before `compileAsync` (4). Each fruit and each cut compiles in play (9). The catch does not release the intro (1). |
| 5 | `frietkot` | medium | One long task (6). Post passes compile in the first draw (7). A 6 s cap (10). |
| 6 | `galaxy` | medium | A boot error after the capability check gives a blank stage (2). No init deadline (11). No backend helper (12). |
| 7 | `tablecloth` | medium | The fire's shaders compile at the first ignition (9). Post passes compile in the first draw (7). |
| 8 | `wires` | small | The cloud bake is one burst of 60 layers (6). A failed context restore is silent. |
| 9 | `pool`, `waterwheel`, `rosewindow` | small | The fail path does not release the intro (1). |
| | `neon`, `deepvent` | ok | Deep vent is the raw WebGL2 reference. Neon has only fault 1. |

### Final slate: Tom's word first

| Toy | Size | Reason |
|---|---|---|
| `pop` | medium | No `.fail` element, no `try`, no context-loss handler (2). One task, with the first compile in the first draw (6). The material tray renders 18 previews in one task on first open (9). |
| `prism` | medium | The Waves view builds its canvas, context, four programs and ten float targets on first use, with no wait state (9). The base fail path does not release the intro (1). |
| `tvtree` | small | Three serial compiles of large shaders against a 6 s cap (10). Fault 1. No context-loss handler. |
| `turing` | small | Eight blocking links (5). |
| `putty` | small | Five blocking links (5). Fault 1. Link status is never read. |
| `balloons` | small | Font waits and a compile against a 6 s cap (10). Fault 1. |
| `rain` | small | Film links after the first frames and pops in (8). Fault 1. |
| `kaleido`, `eyes`, `magnet`, `opal`, `morpher` | small | Fault 1 only. Magnet and Morpher have no context-loss handler. |
| `lava`, `pendulum` | ok | Fault 1 only; one line each. |

### The rest of the main shelf and Slate

| Toy | Size | Reason |
|---|---|---|
| `fire`, `spark` | medium | A boot error gives a blank stage (2). No init deadline (11). |
| `ink` | small | A boot error lifts the intro on an empty tank with no line (2). The mark comes before the first draw (3). |
| `catapult`, `ramen` (Slate) | small | Catapult: a 2.5 MB model after init, against 6 s (10). Ramen: the scene compiles in the frame the intro lifts on (3). |
| `marble`, `plasma`, `snow`, `harmono`, `dandelion` | small | `ready` is page and font only (13). |
| `lichtenberg`, `motorway`, `nvg`, `viaduct` | small | `ready` has no cap (13). |
| `oilslick`, `foil`, `subway`, `glow` | small | A private copy of `pageReady` (13). |

The other main-shelf toys call `pageReady` and mark a drawn frame. They were not read past those two calls.

### Lab outside Slate, and the archive

Swept by script only. They follow the same three old `ready` forms (13): page and font only (`flock`, `musicbox`, `orbits`, `flap`, `tesseract`), no cap (`bismuth`, `mirrorball`, `rubens`, `bread`, `calaeno`, `canal`), or a private race (`fibrelamp`, `saltflat`, `sequin`, `washline`). `ascent` and `eastvan` call no intro at all. Band work excludes them (`docs/standards/process.md`), so they are not ranked.

## Fix first

1. **Star Chart.** It is the S-tier front door and its default renderer changed today. The intro lifts on an empty canvas. It is also the natural reference toy for the contract.
2. **Train Ride, with Border Run.** One fix covers two S-tier toys. It is the heaviest silent load on the shelf, and a bad route file gives a blank stage.
3. **Tornado alley.** A two-minute cap and two load texts are the least graceful load on the shelf.
4. **Bread Machine.** A two-line reorder removes the longest avoidable freeze behind an S-tier intro. It is the cheapest sure win.
5. **Pressure washer or Fireworks.** The worst A-tier loads: blocking links or one long task, and a blank stage on a shader error. Washer already has steps, so it is the smaller job.

Not ranked but worth one decision: fault 1 is one line per toy in 22 toys. With the contract's `load.fail()` it goes away as each toy adopts. Without the contract it is 22 small edits, each in its own toy's chat.

## Follow-ups seen in passing

- `toys.json` tags Star Chart `tech.tier: "webgl2"`, `webgpu: false`. Its default path is now WebGPURenderer and TSL (`starchart/src/main.ts:921-923`). `node tools/techtags.mjs --write` refreshes it.
- Star Chart's fail line still says "WebGL 2 with float targets" (`starchart/index.html:58`).
