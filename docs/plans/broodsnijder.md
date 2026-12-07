# Bread Machine (`broodsnijder`) development plan

Status: active · Bean: `stimming-fs0e`

Tom, 2026-11-30: "can we please establish the list and create a plan for development to the point that even sonnet could do it".

This plan holds the full list of open work and a recipe for each kind of change.
A worker does one work package at a time, in the order below, and stops for Tom's look after each.
Read `docs/toys/broodsnijder.md` first: it says what exists and quotes Tom's direction.

## 1. Rules that bind every package

| Rule | Detail |
|---|---|
| One change at a time | One package, or one item of a package, per commit. Tom judges each in motion. Never bundle. |
| Commit | Only `tools/commit.sh -m "Bread Machine: what; Tom: his words (stimming-fs0e)" -- <paths>`. Never `git add -A`. |
| Docs | A change that makes a line of `docs/toys/broodsnijder.md` false fixes it in the same commit. |
| Servers and browsers | Start none. Check in the in-app pane at `http://localhost:8000/broodsnijder/`. Never Playwright or Chrome. |
| Test tab | Tom plays in the same tab. Leave it on a plain URL (no `?qa`) after a check. Restore only the storage keys you set. |
| Libraries and assets | The pinned set only (three 0.170). No download, no font, no model without Tom's yes. |
| Sound | None. No sound layer until Tom names one. |
| Words | Only where the words are the gag. Three specials have a card: anime, western, 8-bit; the ring has its count. |
| Originality | Take a spirit, never a specific game's art, characters, levels or animations. No brand names. |
| Idle | The frame loop stops when nothing moves. Every new moving thing must end, and must report itself in `step()`'s return. |
| Reduced motion | `frozen` skips cuts, specials and effects. New work must have a plain path. |
| Comments | ASD-STE100, one fact per line, twelve words or fewer. |

## 2. Files

| File | Lines | Holds |
|---|---|---|
| `broodsnijder/src/main.ts` | 3373 | State, breads, specials, shots, camera, tweens, crumbs, sparks, pose, steps, finishes, bagging, arrivals glue, pointer, frame loop |
| `broodsnijder/src/review.ts` | 233 | The review drawer: list, marks, notes, keys, Copy; loaded only with `?review` |
| `broodsnijder/src/loaf.ts` | 462 | Loaf mesh builder; `LOOKS` per bread; crust and crumb canvases |
| `broodsnijder/src/film.ts` | 188 | Film output for cut shots: 24 fps, ACES, grain, and the grades (`uMono`, `uSepia`, `uTint`, `uPix`, `uFish`) |
| `broodsnijder/src/machine.ts` | 177 | The machine meshes |
| `broodsnijder/src/tray.ts` | 150 | Crumb drawer, grain shader, spill |
| `broodsnijder/src/bag.ts` | 187 | Paper bag mesh; `shape(k, lead, len)` folds the mouth and follows the loaf |
| `broodsnijder/src/board.ts` | 107 | The wooden board under the machine; maps drawn in code |
| `broodsnijder/src/finishes.ts` | 728 | Every finish, one function each; `makeFinishes(env)` |
| `broodsnijder/src/arrivals.ts` | 71 | Thirty loaf arrivals, one row each |
| `broodsnijder/index.html` | 146 | Page, CSS for the cards and the film bars |

## 3. How the code works (read before any recipe)

**State.** One object `S` in `src/main.ts` (section `state`). Every field has a default there and the same default in `reset()`'s `Object.assign`. A new field goes in both lines.

**Time.** `tween(seconds, fn, ease)` returns a promise. A sequence is an `async` function of awaits. After every `await`, the next line is `if (ep !== epoch) return;` where `const ep = epoch;` is the function's first line. `reset()` raises `epoch`, so a stale sequence stops.

**Pose.** `place()` runs every frame and sets every transform from `S`. A sequence changes `S` (or the loaf group `g` while `S.mode` is `'placing'` or `'cut'`); it does not keep its own per-frame loop.

**Shots.** `SHOTS` maps a name to `{ from, to, at, fov, roll, shake }`. `fov` is degrees across the frame. Flags: `calm` (smooth push, no sway), `rel` (points measured from `VOID`), `ground` + `streak` (+ `stars`, `scroll`) for the coloured backdrop, `follow` / `trail` / `dock` (camera computed from the loaf in `setCam()`).
The current shot is chosen by `wantShot()`: `S.take` first (arrival and bag sequences), then `S.fx` (finishes), then the lever-pull shots, else `'wide'`. A sequence shows a shot by setting `S.take` or `S.fx` to its name. Every shot but `wide` plays through `src/film.ts`.

**Effects.**

| Call | Does |
|---|---|
| `S.jolt = 0..1` | Shakes the frame once; decays |
| `spawnCrumb(z, kick)` | One crumb at the blade line or near `z` |
| `puffAt(x, y, z, count, kick, tint, spread, big)` | A burst of bits; `tint` is a `THREE.Color` or `null` for crumb colours |
| `spawnSparks(n)`, `jet(x, y, z, n)` | Sparks; a jet goes straight up |
| `markTwinkle(point)` then `await tween(0.45, k => { S.tw = k; }, v => v); S.tw = 0;` | A four-point twinkle at a world point |
| `S.lines = 0..1` | Radial speed lines |
| `S.dark = 0..1` | Dims the frame |
| `freezeCard([big, small], seconds, ep, style, mono)` | Freeze frame with a text card; returns `false` if reset |
| `film.tint(r, g, b, k)` etc. | Grades; set per frame from a trait in `frame()` |

**Traits.** `trait(key)` reads a value from the active special, else from the bread (`BREADS`). `S.special` is `''` or a key of `SPECIALS`.

**QA hooks** (`?qa`): `__slicer.S`, `.next()`, `.reset()`, `.run(sec)` (steps and draws), `.skip(sec)` (steps, no draw), `.anim(v)`, `.bread(id)`, `.arrive(n)`, `.shot.shot`, `.raf`, `.tweens`, `.card(words, style)`, `.review.groups()`, `.review.play(kind, id, laps)`. URL: `?bread=<id>`, `?special=<id>`, `?shot=<name>`.

## 4. The check every package must pass

Run in the pane on `http://localhost:8000/broodsnijder/?qa`, through the JavaScript tool, then paste the result in the commit notes.

```js
const s = __slicer; globalThis.errs = [];
addEventListener('error', e => errs.push(String(e.message)));
addEventListener('unhandledrejection', e => errs.push(String(e.reason)));
const till = async (f, max = 1500) => { let t = 0; while (!f() && t < max) { s.skip(0.1); t++; await null; await null; await null; } return t < max; };
const loop = async (bread, anim) => {
  s.anim(anim); s.bread(bread);
  if (!await till(() => s.S.mode === 'rest')) return 'stuck:arrive';
  s.next(); if (!await till(() => s.S.mode === 'loaded')) return 'stuck:in:' + s.S.take;
  let n = 0; while (s.S.mode === 'loaded' && n < 6) { s.next(); await till(() => s.S.mode !== 'loaded' || (!s.S.auto && s.S.a === 0 && !s.S.kick), 400); n++; }
  if (!await till(() => s.S.mode === 'fanned')) return 'stuck:cut:' + s.S.fx;
  await till(() => false, 30); s.next();
  if (!await till(() => s.S.mode === 'rest')) return 'stuck:bag:' + s.S.take;
  return 'ok';
};
const out = {};
for (const b of ['tin', 'rye', 'baguette', 'lava', 'eye', 'party'])
  for (const a of ['auto', 'special:anime', 'special:ufo']) out[b + '/' + a] = await loop(b, a);
JSON.stringify({ out, errs });
```

Pass: every value is `'ok'`, `errs` is empty, and after a real-time wait `__slicer.raf === 0` and `__slicer.tweens === 0`.
Add the new special, cut or bread to the loops when the package adds one. Run in batches of about ten loops; the pane throttles long scripts.
State on 2026-11-30: 22 combinations run, all `ok`.

By hand: open the toy with `?dev`, open Dev, set one row per stage (`DEV` in `src/main.ts`), and press Play. Under `?qa` the same picks are `__slicer.dev` and `__slicer.devPlay()`.

Then look: take stills of each new beat with `__slicer.run()`; say in the report which beats were seen and which were not.

## 5. Recipes

### 5a. Add a shot

1. Add one row to `SHOTS` in `src/main.ts`. Copy a near one. Keep the eye above `TOP + 0.1` and clear of the loaf's path.
2. Hold it for a still with `?qa&shot=<name>` and look. The film bars crop top and bottom: compose inside the middle band.

### 5b. Add a to-bag cut or an in-bag cut

1. Add the shot (5a).
2. Add its name to `TO_BAG` or `IN_BAG`.
3. Nothing else: `bagIt()` picks one of each at random, never the last one again. Force one with `?tobag=` or `?inbag=`.

### 5c. Add a special

A special is five edits, all in `src/main.ts`, plus the docs. Copy `ufo` end to end as the model.

| # | Edit | Where |
|---|---|---|
| 1 | `SPECIALS.<id> = { weight: 1, finish: '<finish>', <id>In: true, move: 0..1 }` plus a grade trait if it has a look | section `breads` |
| 2 | Shots for the arrival | `SHOTS` |
| 3 | `async function <id>In()`: sets `S.mode = 'placing'`, walks through `S.take` values with tweens, ends with the loaf at `(0, TOP, loafZ(0))`, rotation 0, `S.take = ''`, `S.p = 0`, `S.mode = 'loaded'`, `hover()` | before `layIn()` |
| 4 | `if (trait('<id>In') && cuts && !frozen) return <id>In();` | in `layIn()`, with the others |
| 5 | A branch `} else if (finish === '<finish>') {` that ends with `S.fan = 1` and `S.fx = ''` | in `fanOut()`, before the `slabs` branch |
| 6 | A row `['special:<id>', 'Special · <Name>']` | `ANIMS` |
| 7 | Any prop meshes: built in `build()`, hidden by default, shown from an `S` flag in `place()`; the flag is in `S` and in `reset()` | `build()`, `place()` |
| 8 | Section and table row in `docs/toys/broodsnijder.md`; tick in the bean | docs |

Rules for a special: its own arrival, look and finish; nothing borrowed from another special; a card only if the words are the gag; 15 to 25 s in all; the loaf must end whole and at rest in the cradle after the arrival.

### 5d. Add a regular cut (a finish any loaf can take)

1. A branch in `fanOut()` named for the finish (5c step 5).
2. Name it in the bread: `BREADS.<bread>.finish`, or leave the bread alone and add `['cut:<finish>', 'Cut · <Name>']` to `ANIMS`.
3. If it needs a new slice layout, add an `S` field and a block in `place()` after the slice loop, as `S.float` and `S.pop` do.

### 5e. Add a loaf arrival

One row in `ARRIVALS` in `src/arrivals.ts`: `['Name', seconds, (k, c) => { ... }]`. The header comment lists the stage hand `c`. The loaf must be at its mark, upright and full size at `k = 1`. Check with `__slicer.arrive(n)`.

### 5f. Add a bread

1. `LOOKS.<id>` in `src/loaf.ts` (copy `tin`; every key is needed).
2. `BREADS.<id>` in `src/main.ts` with `finish`, `bite`, `cutsAt`.
3. `'<id>'` in `ORDER`; `makeLoaf('<id>')` in the `loaves` object in `build()`.
4. An option in the Bread `choice` of the bar spec.
5. The docs table.

## 6. The list

Order matters: WP0 first, because the other packages touch the same file.

### WP0. Split `src/main.ts` (no change on screen)

State on 2026-11-30: step 1 is done. The finishes are in `src/finishes.ts` (`makeFinishes(env)`), and `src/main.ts` went from 3298 to 2623 lines. The check: all 17 cuts and all 10 specials ran a full loop with no errors, and the page was idle at rest.
The way it was done, for the next steps: cut the code out, wrap it in a factory that takes `env`, and read the names that change (`epoch`, `loaf`, `BREAD`, `frozen`, `cuts`) through `env`. `tsc` with `checkJs` on the cut-out file lists every other name it needs; those go in the `env` object.
Next steps, in this order: the special arrivals (`flyIn` to `pigeonsIn`, about 420 lines) to `arrivals-special.js`; the props (`buildWorks`, `buildFlock` and the prop parts of `build()`) to `props.js`; the pointer code to `pointer.js`.
A finish now goes in `src/finishes.ts`, not in `fanOut()`: recipes 5c step 5 and 5d step 1.

`src/main.ts` is 2429 lines; the code standard asks for about 800. A split makes every later package smaller and safer.

- [ ] Move each special to its own module: `specials/anime.js`, `orbit.js`, `western.js`, `ufo.js`, `bit.js`, `claw.js`, `risen.js`, `magic.js`, `ring.js`. Each exports `{ id, def, shots, build(ctx), pose(ctx), arrive(ctx), finish(ctx) }`.
- [ ] `src/main.ts` keeps the registry: it merges `shots` into `SHOTS`, calls `build` in `build()`, `pose` in `place()`, and replaces the `if (trait('xIn'))` chain and the `fanOut()` branches with a lookup by id.
- [ ] `ctx` is one object that holds what a special may touch: `S`, `tween`, `TOP`, `loafZ`, `loaf()` getter, `scene`, `col`, the effect calls of section 3, `freezeCard`, `markTwinkle`.
- [ ] Move the regular finishes (`plain`, `slash`, `slabs`, `katana`, `erupt`, `stare`, `party`) to `src/finishes.ts` the same way.
- [ ] Add each new module to the `modulepreload` list in `index.html`.

Done when: the section 4 check passes for all six breads and all nine specials; a still of each special's arrival matches a still taken before the split; `src/main.ts` is under 1300 lines. Move one special per commit.

### WP1. The bag crinkles with the loaf (built 2026-11-30; Tom judges it)

Tom: "can the bag crinkle pls follow the collision of the bread going in".

- [x] `src/bag.ts`: `shape(k, lead)`. `lead` is the bag-local x of the loaf's leading end; pass `Infinity` for an empty bag.
- [x] Per ring at x: `taut = smoothstep(lead - 0.06, lead + 0.02, x) * (1 - smoothstep(lead + 0.66, lead + 0.71, x))`. Empty ring: height `HH * 0.78`, sag `0.045`. Taut ring: height `HH`, sag `0.004`. Blend by `taut`.
- [x] A wave at the leading end: `bump = exp(-((x - lead) / 0.05) ** 2)`; add `0.02 * bump` to the height and multiply the jitter by `1 + 2.5 * bump`.
- [x] Re-roll the crinkle as the loaf passes: for rings within 0.12 of `lead`, offset the jitter index by `Math.floor(lead * 60)`.
- [x] `src/main.ts`: `shapeBag()` passes the lead. While `S.mode === 'bagging'` and the loaf is in sight: `lead = g.position.x - 0.334 - (BAG_X + S.bagX)`. Keep the last value in a new `S.lead` once the loaf is hidden; set `S.lead = Infinity` when the new bag drops. Call `shapeBag()` from `place()` while bagging.

Done when: the empty bag sits slack; the bag fills and tightens from the mouth inward as the loaf enters; a ripple runs ahead of the loaf; the closed bag stays taut round the loaf; section 4 passes.

As built: the values differ a little from the lines above (the rise starts 0.15 before the loaf's front; the gussets flatten where the bag is full, or the crust shows through). `slideTo()` in `bagIt()` sets `S.lead` and calls `shapeBag()`.

### WP2. A variety of to-bag cuts and in-bag cuts (built 2026-11-30; Tom judges it)

Tom: "we need a variety of to bag cuts and in bag cuts".

- [x] `const TO_BAG = ['slide', ...]` and `const IN_BAG = ['inbag', ...]`; `bagIt()` draws one of each, never the one it drew last time.
- [x] Add a `watch` flag for shots with a fixed eye whose aim follows the loaf, beside `follow` in `setCam()`.

| List | Shot | Eye | Aim | Lens | Shows |
|---|---|---|---|---|---|
| To bag | `slide` (exists) | Beside the loaf, moves with it | Just ahead of the loaf | 46 | The run along the chute |
| To bag | `slideTop` | Above the loaf, moves with it: loaf + (0, 1.1, 0.25) | loaf + (-0.2, 0, 0) | 50, roll 0.3 | Straight down on the loaf and the rails |
| To bag | `slideBack` | Behind the loaf, moves with it: loaf + (0.75, 0.2, 0.1) | loaf + (-0.6, 0.08, 0) | 60 | A chase: the bag mouth grows ahead |
| To bag | `slideMouth` | Fixed, by the bag mouth: (-0.75, TOP + 0.33, 0.62), `watch` | The loaf | 44 | The loaf comes toward the lens |
| To bag | `slideRail` | Fixed, on the deck: (-0.3, TOP + 0.03, 0.6), `watch` | The loaf | 38 | Rail level; the loaf slides past, huge |
| In bag | `inbag` (exists) | Inside, at the closed end | Out of the mouth | 78 | The heel comes at the lens |
| In bag | `mouth` | Over the mouth: (-0.15, TOP + 0.36, 0.55) | (-0.9, TOP + 0.1, 0.25) | 50 | Over the loaf's shoulder, into the bag |
| In bag | `bulge` | Outside, side-on: (-1.0, TOP + 0.5, 1.15) | (-0.95, TOP + 0.14, 0.25) | 40 | The paper fills and ripples (needs WP1) |
| In bag | `floor` | Inside, on the base near the mouth: (-0.6, TOP + 0.02, 0.25) | (-1.3, TOP + 0.16, 0.25) | 70 | The loaf slides overhead |
| In bag | `seamTop` | Above the bag: (-0.95, TOP + 1.0, 0.3) | (-0.95, TOP, 0.25) | 44, roll 0.2 | Straight down: the bag swells along its length |

Tune each eye with `?qa&shot=<name>` until the loaf is in frame and nothing clips. Done when: ten baggings in a row show a mix, no shot puts the camera inside the bread, and section 4 passes.

As built: five to-bag shots and four in-bag shots. `floor` is not built: the loaf slides along the bag floor and would pass through the lens. Moving shots use a `ride` flag (eye and aim offsets from the loaf); fixed ones use `watch`. The eyes differ from the table above: read `SHOTS`. Checked: a still of each shot on the tin loaf, and eight full loops with a mix of shots, no errors.

### WP3. Special 10: Pigeons (built 2026-11-30; Tom judges it)

- [x] Arrival: a flock of six to eight pigeons carries the loaf in on strings, badly: it dips, swings, nearly hits the blade frame, and they let go over the cradle. A pigeon is a low-poly body, two flapping wing planes and a head; grey with a pale wing bar. Feathers fall after (use `puffAt` with a grey tint and `big` 2).
- [x] Finish: the slices fall open; the flock comes back, lands along the chute lip, and pecks at the crumbs; a jolt sends them off.
- [x] No card. Look: plain daylight, no grade.
- [x] Follow recipe 5c. Flapping is a sine on wing rotation from `S.phase`; the flock is visible only while an `S.flock` flag is on.

As built: seven birds; the row lands on the counter in front of the machine, not on the chute lip (no free deck there). State: `S.flock`, `S.flockK`, `S.peck`, `S.scatter`, `S.strings`; the flock clock `flock.t` runs only while `S.flock` is on. Checked: stills of the haul, the drop, the landing and the pecking on the tin loaf; full loops on all six breads; a reset in the middle of the haul hides the flock.

### WP4. A selection of regular cuts per bread

Tom: "we'd wanna have a selection of cuts that are a bit on the nose for the type of bread". Each bread has one today. Add two each; a bread then draws one of its three at random. Change `BREADS.<id>.finish` to `finishes: [...]` and draw in `fanOut()`.

| Bread | Has | Add |
|---|---|---|
| Tin loaf | `plain` | `toast`: the slices pop up in pairs, as from a toaster. `stack`: they fall into one neat leaning stack, then slump. |
| Stone rye | `slabs` | `quarry`: cracks run across first, then blocks drop. `anvil`: one slice at a time rings the deck and bounces once. |
| Baguette | `katana` | `rounds`: it falls into coins that roll off along the chute. `accordion`: the cut loaf stretches open and squeezes shut twice. |
| Lava loaf | `erupt` | `flow`: the slices sag and slide apart like slow lava. `cool`: the glow dies slice by slice with a hiss of sparks. |
| Quiet loaf | `stare` | `blink`: the eyes open and shut in the gap between each pair of slices in turn. `hide`: the slices close up again when the pointer comes near. |
| Party loaf | `party` | `conga`: the slices shuffle off along the chute in a line and back. `cannon`: one confetti blast and every slice jumps. |

State on 2026-11-30: `finishes` and the draw are built (`S.finish`, set in `layIn()`); `toast` and `stack` are built for the tin loaf. Ten remain. To add one: the branch in `fanOut()`, its name in the bread's `finishes`, an `ANIMS` row, a doc row.

One finish per commit, by recipe 5d. The `stare` family needs eyes on any loaf: first move `addEyes()` to run for every loaf in `loaves`.

### WP5. Tune pass (known weak spots)

One item per commit. Each needs Tom's look.

- [ ] Western: the loaf's two stare shots read as plain crust. Give the loaf a face for this special only (two seeds as eyes on the heel), or drop to one shot.
- [ ] Claw finish: the lifted slice leaves the top of the film frame; lower the lift or raise the shot.
- [ ] Ring: confirm the 1, 2, 3 numerals show in live time.
- [ ] Magic: confirm the card flourish and the overhead sawn shot.
- [ ] Bag cuts add about 5 s to every loaf; offer a short form for the plain tin loaf.
- [ ] Slide shot: late in the take the bag hides the loaf; end the take earlier.
- [ ] Arrivals: view all thirty; cut or retune the weak ones; check them on the baguette.
- [ ] Specials on the baguette and lava loaf: check framing of each arrival, since the shots were framed on the tin loaf.
- [ ] Orbit: crumbs on the chute do not float while the slices do.
- [ ] Reduced motion: check the whole loop by hand on a device with the setting on.
- [ ] Favicon `shared/favicons/broodsnijder.png`: needs Tom's yes for the tool that makes it.
- [ ] The three Japanese words (パン設置, パン切断) need a native check.

### WP6. A longer cut through the machine, with a pulse (blocked)

Tom: "we want to enhance and lengthen what happens as it goes through the cutting machine -- perhaps an orchestral or rhythmic thing".
Blocked until Tom answers three things: which sound layers, if any; who drives the long cut (the lever, or film once the blades bite); how long one loaf takes. Options A (rhythm) and B (orchestra) are in the session notes of 2026-11-29. Do not start without his answers.

### WP7. The machine and its stand (Tom, 2026-11-30)

Tom: "we want to get a PBR wooden slate the machine sits on -- we want to be able to swirl through the crumb tray and make a mess -- also we wanna turn on the machine: it's got a little new switch to the side -- then let's invent or add functions to the green and red button -- any other PBR refinements to the machine we can make?"

One item per commit; Tom judges each.

- [x] The wooden board (`src/board.ts`).
- [x] Swirl through the crumb tray: a drag in the open tray pushes the grains about, and throws some out over the board.
- [x] A power switch on the cabinet's side. Tom decides what "off" stops. Built as proposed: off locks the lever; green is auto-cut; red is an emergency stop.
- [x] Functions for the green and the red button. Tom picks from the proposals. Built as proposed: off locks the lever; green is auto-cut; red is an emergency stop.
- [ ] More PBR on the machine. Tom picks from the proposals.

### WP8. Fifteen breads (Tom, 2026-11-30)

All fifteen are built; `magnet` is the last. The breads table in `docs/toys/broodsnijder.md` holds each one. What follows is the method, for a new bread. One bread per commit, by recipe 5f, each with its own cut by recipe 5d. A glossy, see-through bread sets `gloss: [roughness, opacity]` in `LOOKS` (as `ice` and `jelly` do) and `makeLoaf()` builds its material from it. A metal bread sets `metal: [metalness, roughness]` (as `gold` does).

### Direction now (Tom, 2026-11-30)

"we're not yet tying cuts to breads YET -- we are mainly gonna flesh out the cuts now (that's the main draw of the toy)". New breads are looks only and take the plain cut. New work goes into the cuts of each stage. Every cut must be playable by type: the Dev reel (`devReel()`, `REELS`) plays them all.

### WP9. Fifteen cuts per type (Tom, 2026-11-30: "lets have 15 min for each"; "just plan them out first maybe before making them")

A plan only. Nothing here is built. Tom strikes, swaps or adds, then names the type to build first.
Spawn (30) and After cut (27) already have 15 or more. Four types need 35 new cuts. Wrap and clip (2) have no Dev row and stay at 2 (Tom, 2026-11-30: "No, leave them").

Build rules: one type per commit; each new cut joins its type's list, so its Dev row and its reel pick it up; Auto draws from the whole list; each cut is framed on the tin loaf and the baguette before the commit.

#### Cutting cuts: 5 to 15 (the shot while the lever moves)

Built 2026-11-30 (Tom: "Cutting cuts"); Tom judges it. All ten as named below; `LEVER_SHOTS` and `LEVER_NAMES` in `src/main.ts`. Auto draws three per loaf (`drawLevers()`). New shot flags: `knob` (the aim follows the lever knob) and `spin` (the eye circles the machine). Known: Wire macro aims above the baguette's low top.

Have: Low, Face, Macro, Push, Side. Auto today always plays Macro, Push, Side; with 15 it draws three per loaf.

| # | Name | What the camera does |
|---|---|---|
| 6 | Blade line | At wire height on the exit side, looking back through the wires; the slices come out at the lens |
| 7 | Grip | Close on the red knob as it goes down; the aim follows the knob; the loaf soft behind |
| 8 | Crumb rain | Low on the deck past the blades; the crumbs fall toward the lens |
| 9 | Barcode | Straight down on the blade bank, frame turned a quarter; the loaf crosses the wires like a barcode |
| 10 | Dutch | Three quarters from the front, the frame tilted hard |
| 11 | Crane | One long rise from the counter to high over the machine, through the whole pull |
| 12 | Nose ride | Rides just ahead of the loaf's front face, into the wires |
| 13 | Rail | Low behind the pusher, along the line of travel; the blades loom ahead |
| 14 | Wire macro | Very close on one wire where it bites the crust; shake and crumbs |
| 15 | Circle | The camera circles the whole machine while the blades run |

#### Before bag cuts: 5 to 15 (the slide down the chute)

Built 2026-11-30 (Tom: "Yes, before bag"); Tom judges it. As named below, but #13 Under chute became Over the bag: the chute is solid, so from under it the loaf never shows. `TO_BAG` and `BAG_NAMES` in `src/main.ts`. New shot flags: `whip` (the aim snaps between two points), `twist` (the eye swings over the loaf), `zoom` (a dolly zoom's lens from start to end). The held frame pauses the slide itself in `bagIt()`.

Have: Beside, Top, Chase, Mouth, Rail.

| # | Name | What the camera does |
|---|---|---|
| 6 | Bag's eye | From just inside the bag's mouth, looking up the chute; the loaf comes at the lens |
| 7 | Floor skid | Flat on the chute floor ahead; the loaf slides over the lens |
| 8 | Train | Low and wide from the side; the loaf passes huge, like a train |
| 9 | Whip pan | Starts on the machine and snaps along the chute to the bag as the loaf arrives |
| 10 | High track | High over the chute, tracking with the loaf; the board's grain below |
| 11 | Long lens | Far away on a long lens: loaf, chute and bag stacked flat |
| 12 | Roll | The camera turns round the loaf's long axis as it slides |
| 13 | Under chute | Below the chute among its struts, looking up at the loaf passing over |
| 14 | Held frame | The slide stops in a grainy freeze for a beat, then goes on; no card |
| 15 | Vertigo | A dolly zoom on the bag's mouth: the bag stays the same size, the room stretches, the loaf nears |

#### Put in bag cuts: 4 to 15 (the loaf fills the bag)

Built 2026-11-30 (Tom: "Yes, put in bag"); Tom judges it. All eleven as named below; `IN_BAG` and `BAG_NAMES` in `src/main.ts`. Effects live in `bagIt()`: Last light dims the frame, Crumbs first drops crumbs into the bag, X-ray uses `bagKit.see(k)`, Backlit uses `bagKit.glow(k)`, Breath scales the bag; Mouth spin uses the shot flag `turn`. Known: Last light and Crumbs first look much like Inside.

Have: Inside, Over the mouth, Side bulge, Top.

| # | Name | What the camera does |
|---|---|---|
| 5 | Last light | Inside the bag: the mouth is a bright window, and it goes dark as the loaf fills it |
| 6 | Crumbs first | Inside, low: crumbs tumble in ahead of the loaf in the dim light |
| 7 | Heel goes | Low at the mouth: the loaf's heel slides away into the paper |
| 8 | End swell | From beyond the bag's closed end: the paper swells toward the lens |
| 9 | X-ray | From the side; the paper turns see-through for a beat and shows the loaf's shape inside |
| 10 | Pull out | Starts close on the mouth and pulls back to the whole room |
| 11 | Side track | Tracks along the bag as it fills, at paper height |
| 12 | Crease macro | Very close on one crease as it stretches tight |
| 13 | Breath | Side on: the bag puffs once as the air is pushed out |
| 14 | Backlit | Low behind the bag, the lamp glowing through the paper; the loaf a dark shape |
| 15 | Mouth spin | Looking straight into the mouth, the frame turning a slow half turn as the loaf goes in |

#### Put on bread cuts: 11 to 15 (board to cradle)

Built 2026-11-30 (Tom: "Yes, put on bread"); Tom judges it. All four as named below; `PUT_NAMES`, `PUT_WAYS` and `putOnBy()` in `src/main.ts`, the hook in `buildHook()`. With no special, Auto draws one of the five regular ways. WP9 is done: every type with a Dev row has 15 or more.

Have: Plain hop and the ten specials' arrivals. The four new ones are regular, with no special look.

| # | Name | What happens |
|---|---|---|
| 12 | Toss | Thrown from the board in a high spinning arc; it lands in the cradle with a bounce |
| 13 | Shove | Pushed in from the side across the deck; it skids and stops against the pusher |
| 14 | Hook | A hook on a chain lowers it from above the frame and lets go |
| 15 | Blink | It vanishes from the board and pops into the cradle with a twinkle |

### WP10. A special is one theme from start to end (note for later; not planned yet)

Tom, 2026-11-30: "a thing with the special cuts -- and their designate sub cuts (e.g. bag slice etc) should all follow a theme -- we don't need the furniture of the table with the slicer aboard it (maybe the slicer sometimes) to fill in a vision -- note for future".

What it asks, in my words:
- A special owns every stage of its loaf: the way in, the cutting, the after cut, the bag. Today a special has its own arrival and finish, and the cutting and bag stages fall back to the shared cuts.
- Each stage of a special follows the special's theme (the western's bag cut is western, the 8-bit's slice is 8-bit).
- A special need not show the board and the machine. It can build its own scene for the vision; the slicer shows only when the theme wants it.

Not started. Plan it with Tom before any build.

Tom, 2026-11-30: "saucer, anime and orbit get the full treatment". A plan only; nothing is built. Tom strikes or swaps, then names the special to build first.

How it works in the code: a special gets its own entry per stage (`cutting`, `toBag`, `inBag`, `wrap`, and a `scene`), and those take the place of the shared cuts for its loaf. The scene holds for the whole loop, from the way in to the bag leaving. One special per commit; within a special, one stage per commit if Tom wants to judge each.

#### Anime: speed lines, flat colour, freeze cards

Built 2026-11-30 (Tom: "Anime"); Tom judges it. As planned. In `SPECIALS.anime`: `scene`, `cutting`, `toBag`, `inBag`, `wrap`. The scene lives in `animeOn()` and `animeGround()`; the panels in `aimPanels()`, `filmAdd()` and `film.addPanels()`; the bag silhouette in `bagKit.ink(k)`. The special's own cuts (`OWN_LEVER`, `OWN_TO_BAG`, `OWN_IN_BAG`) show in Dev and the reels but not in Auto for other loaves. The scene starts at the lay-in: the loaf at rest still sits on the board.

| Stage | Today | Full treatment |
|---|---|---|
| Scene | The room | The room goes for the whole loop: flat colour backdrops with speed lines behind every shot, a new colour per stage. The machine stays; the board does not. |
| Way in | Fly-in, stare-down, the BREAD PLACED card | Kept |
| Cutting | Shared shots | Manga panels: the frame splits into three slanted panels (the knob going down, the wires, the loaf's face), with a white flash on each bite |
| After cut | Slash | Kept |
| Before bag | Shared shots | Dash: the loaf crosses to the bag in two frames, with after-images and a speed-line burst |
| Put in bag | Shared shots | Final blow: the bag in black against a red sky backdrop, and a third card in the same stencil, パン袋詰め (BREAD BAGGED) |
| Wrap and clip | Shared | Impact frame: the clip snaps on, and the picture flips to black and white for two frames |

#### Saucer: night, the beam, 1950s science fiction

Built 2026-11-30 (Tom: "Saucer"); Tom judges it. As planned; the put in bag stage and the clip are one move (`wrap: 'beamUp'` in `bagIt()`), with `bagLift` as its shot. The scene lives in `ufoStays()`, `makeField()`, the light changes in `place()`, and the star backdrop in `setCam()`; the saucer hovers at `ufoHigh()` between jobs. The scene starts when the saucer brings the loaf.

| Stage | Today | Full treatment |
|---|---|---|
| Scene | The room | Night for the whole loop: a dark sky full of stars, a green cast, the board as a patch of field; the saucer stays overhead from the way in to the end |
| Way in | Down the tractor beam | Kept |
| Cutting | Shared shots | Scanner: no hand on the lever; the beam pulls it, and a green scan line sweeps the loaf as the wires go through. Shot from under the saucer, down the beam |
| After cut | Abduct | Kept |
| Before bag | Shared shots | Beam carry: the loaf floats to the bag in the beam, turning slowly, instead of sliding |
| Put in bag | Shared shots | The bag is taken too: the loaf goes in, the bag rises into the saucer |
| Wrap and clip | Shared, and the bag is carried off | The saucer leaves with the bag, fast, and a twinkle marks where it went |

#### Orbit: space, slow and grand

Built 2026-11-30 (Tom: "Yes, Orbit"); Tom judges it. As planned. The scene lives in `orbitOn()`, `makePlanet()` and `place()`; zero-g crumbs in `stepCrumbs()` (they float off and are dropped once far away); the bag stages in `bagIt()` (`bagDock`, `seal`, `wrap: 'clampDrift'`). All three planned specials now have the full treatment.

#### 8-bit (built 2026-11-30)

Tom: "ok go for 8 bit -- risen and magic", then "just do 8 bit for now". Built without a separate plan step, at Tom's word; Tom judges it.

| Stage | Full treatment |
|---|---|
| Scene | A brick ground (`makeBricks()`) under a flat sky (`flatMap`), with the fat pixels and 12 pictures a second it already had |
| Cutting | Side scroll: a far, flat, side-on view; a white flash at each third of the bite |
| Before bag | Jump: two stepped hops along the chute (`jumpSide` shot) |
| Put in bag | Item get: the bag blinks, a coin pops out (`coinMesh`, `S.coin`) |
| Wrap and clip | Bag get: the mouth folds in steps, then the card `CARD_BAGGET` |

Risen and Magic wait for Tom's word.

| Stage | Today | Full treatment |
|---|---|---|
| Scene | The room after the docking | Space for the whole loop: the machine floats among the stars; no board, no room |
| Way in | The docking among the stars | Kept |
| Cutting | Shared shots | Zero-g cut: slow and wide, the crumbs float off instead of falling, and a large planet rises behind the machine through the cut |
| After cut | Drift | Kept |
| Before bag | Shared shots | Bag docking: the bag drifts in like a capsule, turns square to the loaf, and the loaf docks into it |
| Put in bag | Shared shots | Seal: the mouth closes like a hatch with a puff of frozen air |
| Wrap and clip | Shared, and the bag is carried off | The clip locks like a docking clamp, then the bag drifts away into the stars, smaller and smaller |

### WP11. The review drawer (built 2026-12-06; Tom: "Good, commit")

Tom, 2026-12-06: "an elegant way for me to review all the cuts and ensure they can easily be fixed and refined -- this will be a large task". He picked notes over a live tuner ("Note it, you fix") and the drawer in the toy over a separate page ("Drawer in the toy").

**Intent.** Tom judges every cut once, in a fixed order, with a verdict and a note. The notes are the fix list. Each fix is one commit; Tom judges it, then the cut goes back to him.

**Goals.** All cuts in one list. One click plays one cut at once. One key marks it. The marks survive a reload. A fixed cut shows that it waits for a second look.

**Non-goals.** No live tuner. No save into the repo (that needs a change in `tools/build.mjs`, outside this toy). No change to a cut in this package. The plain toy and `?dev` stay as they are.

**Approaches.**

| | Approach | Trade | State |
|---|---|---|---|
| 1 | A drawer in the toy page, opened by `?review` | All in `broodsnijder/`; the drawer takes width from the picture | Tom's pick |
| 2 | A separate page with the toy in a frame | Clean split; messages across the frame; the frame size is not the toy's size | Not picked |
| 3 | More rows in the Dev panel | Cheapest; the bar has no text field and no list, so no notes and no count | Dropped |

**The drawer.**

| Part | Does |
|---|---|
| Open | `?review` on the toy URL. Without it, nothing changes. |
| Place | A panel on the right, about 300 px. The picture narrows to make room. |
| Head | "Review" and the count of marked cuts, for example 41/134. A Copy button. |
| List | Seven groups that fold: Spawn 30, Put on bread 15, Cutting 19, After cut 27, Before bag 19, Put in bag 19, Wrap and clip 5. That is 134 rows. A special's own cut carries the special's name. Each row has a dot: none, good (green), fix (amber), drop (red), fixed (blue). |
| Foot | Good, Fix, Drop, a one-line note, and Previous, Replay, Next. |

**Play.** A click sets that one cut; the other stages go to Auto. The loop runs with no draw to the start of that stage, so the cut starts in about a second. The stage plays in real time, stops at its end, holds a second and plays again. After three plays a fresh loaf comes to rest out of sight; Replay plays the cut again. A special's own cut plays with its special, so its scene is right. The tag in the top left names the cut, as the reel does.

**Mark.** Good and Drop save and go to the next cut with no mark. Fix puts the cursor in the note; Enter saves and goes on. Keys, when the note has no focus: left and right arrows for previous and next, R replay, G good, F fix, D drop.

**Notes.** Browser storage, key `stimming.broodsnijder.review`: per cut, the verdict, the note and the date. Copy gives a plain text list of every Fix and Drop with its note, by stage, and the counts.

**The fix loop.** A list in the code, `REVIEW_FIXED`, holds each cut fixed since its mark, with the ISO time of the fix. A Fix mark older than its fix shows blue: fixed, look again. Tom marks it once more.

**Calls made here, for Tom to check.**
1. The bar's bread plays every cut. A bag normally moves the bar to the next bread; the review keeps its bread.
2. With camera cuts off or with reduced motion, the drawer says so and plays nothing.
3. Wrap and clip needs no Dev row: each special wrap belongs to one special, so it plays with that special; the plain wrap plays with none.
4. Three plays, then the toy goes back to a loaf at rest, so an open drawer does not run forever and the toy is ready for play by hand.
5. With reduced motion on, the drawer plays nothing. The site's Access switch counts too (`stimming.access`).

Added on Tom's word after the first look: a Full motion button on the drawer's last line when the site's Motion choice blocks the cuts ("Yes, add it"); a gold star on each cut that belongs to a special ("mark special / high fi cuts with a star").

Tom approved the design on 2026-12-06 ("Approve").

#### WP11 build plan

Spec: the design above. Checks run in the in-app pane on `http://localhost:8000/broodsnijder/?review&qa`; this toy has no Node test.

**Global constraints.** Only `broodsnijder/`, this plan, `docs/toys/broodsnijder.md` and the bean. No change in `shared/` or `tools/`. Without `?review` the toy is byte-for-byte the same in behaviour. Comments in ASD-STE100. Idle: no frame request once a play ends and the toy is at rest.

**Review focus** (each has its check in the task that owns it).
1. A new pick during a play stops the old play at once; two drivers never run.
2. Reset, or a bread pick on the bar, ends a play.
3. Keys typed in the note never reach the toy or the marks.
4. Blocked storage: the drawer works; marks do not persist; no error.
5. A stage that never ends: the run to it stops after 2000 steps, the play after 30 s; the tag says `stuck`.

**Task 1. The play engine, in `src/main.ts`.**

| Item | Decision |
|---|---|
| Stage markers | `bagCut.step`: `'to'` at the before bag cut, `'in'` at the put in bag cut, `'wrap'` at `slideTo(1)`, `'done'` once the bag has left. `reset()` sets `''`. |
| Owner | `ownerOf(cut) -> string`: the special whose `cutting`, `toBag`, `inBag`, `wrap` or `finish` is `cut`, else `''`. |
| Groups | `reviewGroups() -> [{ kind, name, items: [{ id, label, special }] }]`. Kinds and order: `spawn`, `put`, `lever`, `after`, `tobag`, `inbag`, `wrap`. Lists come from `REELS`; `wrap` is `plain` plus each special's `wrap`. Ids are the internal values; a spawn id is the arrival's name. |
| Play | `reviewPlay(kind, id) -> Promise<'done' \| 'stopped' \| 'stuck'>`. It sets every Dev pick to Auto, then the one pick. `DEV.putOn` is the owner special, else `'plain'` (no chance special), except for kind `put`. Three laps; each lap is `lap = ++DEV.run`, `devLoop('bagged', lap)` unawaited, a run with no draw to the stage start, real time to the stage end, a hold of 0.8 s. A change of `DEV.run` stops it. |
| Start and end | `STAGE_AT`: per kind, the dev loop's stop, the review's stop (`DEV.stopAt`), a start test and an end test. Starts read `DEV.at` (set by `devLoop` at each stage) and `bagCut.step`, as the dev loop moves on in the same moment. The stop gates in `fanOut()` and `bagIt()` end the sequence where the next stage would start, so a hold shows no other cut. |
| Run with no draw | Chunks of `skip(0.1)` with three `await null` between, as the loop check in section 4 does. |
| Bread | The bar's bread at the click, set again before each lap. |
| Hooks | `__slicer.review = { groups: reviewGroups, play: reviewPlay }`. |

Check: under `?qa`, play the first and the last item of each group with `__slicer.review.play`; each returns `'done'`; `errs` is empty. Then a play, and a second play 0.5 s later: the first returns `'stopped'`. Then a play and `__slicer.reset()`: it returns `'stopped'`. After the last, a wait: `raf === 0`, `tweens === 0`.

**Task 2. The drawer, in a new `src/review.ts`.**

| Item | Decision |
|---|---|
| Entry | `makeReview({ stage, groups, play, canPlay, tag, fixed }) -> void`, called from `src/main.ts` only when `qs.has('review')`. |
| Place | A fixed panel on the right, 300 px; the page gets the class `reviewing`, and `index.html` CSS gives `main` a right margin of 300 px. The stage's `ResizeObserver` does the rest. |
| List | Seven groups that fold, open one at a time. Row: dot, label, the special's name in grey. The playing row is marked. |
| Foot | Good, Fix, Drop, the note line, Previous, Replay, Next. |
| Marks | Storage key `stimming.broodsnijder.review`, JSON `{ "<kind>:<id>": { v: 'good' \| 'fix' \| 'drop', note, date } }`, read in `try`. Good and Drop go to the next row with no mark. Fix focuses the note; Enter saves and goes on. |
| Keys | On `keydown` in capture, only when the note has no focus: ArrowLeft, ArrowRight, `r`, `g`, `f`, `d`. They call `preventDefault` and `stopPropagation`. Keys in the note call `stopPropagation` only. |
| Count | `marked/total` in the head. |
| Copy | Plain text to the clipboard: counts, then each Fix and Drop as `Stage · Label: verdict: note`, by group. |
| Blue | `REVIEW_FIXED` in `src/main.ts`, `{ "<kind>:<id>": "<ISO time>" }`, empty at first. A Fix mark older than that time shows blue. |
| No play | When `canPlay()` is false (camera cuts off, or reduced motion), the foot says why and rows do not play. |

Check: open `?review`; click three rows in three groups; each plays and the tag names it. Mark Good, Fix with a note, Drop; reload; the dots and the note are back. Type `g` and Space in the note: no mark, no toy step. Copy, then read the clipboard text. Then restore only the review key.

**Task 3. Tom's look, docs, commit.** Tom judges the drawer live. On his yes: the Dev section of `docs/toys/broodsnijder.md` gets the review drawer, Tests and QA gets the check, WP11 gets its state, the bean gets its line. One commit through `tools/commit.sh`, then push.

### WP12. The world stays in the special's theme (note for later; not planned yet)

Tom, 2026-12-06: "after a premium cut (like anime or orbit) the table won't come back -- we stay within the premium cut theme for the world as well -- to be explored after".

Today a special with the full treatment holds its scene until its bag leaves; then the board and the room come back for the next loaf. Tom wants the theme to stay for the world after that. Open for Tom: how long it stays, whether the next loaves take the special's cuts too, and what brings the room back. Not started; explore with Tom after WP11.

## 7. Out of scope

Anything in `shared/`, the menu `index.html` beyond the one Lab tile, `toys.json` beyond this toy's entry, `docs/toy-ideas.md`, any sound, any new library, any move out of the Lab, `data-done`.
