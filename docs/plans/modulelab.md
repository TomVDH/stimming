# Module lab: tune each shared module against the toys that use it

Status: done; modlab retired into FX lab (phase 3) · Beans: `stimming-eard` (phase 1), `stimming-ivjc` (phase 2)
Data: [inventory-stack.md](../inventory-stack.md).

## Goal

Tom tunes each shared module's look live. He sees, for every toy that uses the module, the values that toy passes, and whether the module's knobs reach them.

## Where it lives

A new lab, `modlab/` (Tom, 2026-11-28: "New modlab instead"). `fxlab/` keeps its cards and "Check a copy".
`glasslab/` stays the rain-on-glass A/B bench. `introlab/` is retired (2026-12-08); the desk's Intro tab is the shell's bench. No file in `shared/` changes.

## What it adds

| # | Part | What Tom sees |
|---|---|---|
| 1 | Users strip | Each tab lists the toys that load the module, main shelf first. A click opens the toy in a new tab. |
| 2 | Coverage | Each slider shows a tick per toy at the value that toy passes. A tick outside the slider's range turns red. A click on a tick loads that toy's values into the knobs. |
| 3 | Copies | Each tab lists the toys that keep their own copy: file, line and source. A copy with the module's exact maths says so. `fxlab/` "Check a copy" holds only a few of these toys; the lab names them. |
| 4 | New cards | Bundles with no card today, one at a time: `daytime.js` (sun, moon, key light, lamps, on an hour slider), `clouds.js`, `smoke.js`, `precipfield.js`. |
| 5 | Plain modules | Modules with no picture (`gl.js`, `detail.js`, `loadwatch.js`) get a row each: users and the calls they make. No knobs. |

## Data

- `tools/stackaudit.mjs` learns to read each module's call sites and the literal values a toy passes, for example `bloomChain(gl, { threshold, cap })` or the grade uniforms. It writes them to `docs/inventory-stack.json` under each toy.
- A value the script cannot read (computed at run time) gets no tick. The toy's name shows under "At run time". The lab never guesses it.
- `tools/stackaudit.mjs --write` also writes `modlab/data.json`: users, call sites and copies per module. Pages ships `modlab/`, not `docs/`.
- `modlab/` reads `data.json` with `fetch`. It loads no toy code.

## Build order

One step at a time, each shown to Tom before the next.

1. Done: the value reader in `tools/stackaudit.mjs`, for `glow.js`, `grade.js` and `output.js`.
2. Done: `modlab/` draws glow, grade and output on one test scene, with users and coverage ticks.
3. Done: the copies list on those three tabs.
4. Done: the Daytime tab. A street scene from `dayAt()`: sky, sun, moon, stars, key light, six lamps on `photocell()`. Preset buttons ease the hour with `dayClock()`; Now reads `localHour()`.
5. Done: the Clouds tab. A deck in km, as in East Van Alley, marched with the lab's phase; shafts from `clShaftsField()` and `clShaftLook()`, gated by `clShaftGate()`. The phase lobes run a lab copy of `clPhase()`, plotted against the shipped curve.
6. Done: the Smoke tab. A test plume lit with `smLight()` and `smPhase()`; the knobs are `SmLook`'s, and each toy's look shows as ticks (ambient after the toy's own scale).
7. Done: the Precip tab. Instanced drops cross one lamp's cone, drawn with the module's parts; the knobs are `PfPreset`'s, with `PF_SNOW` and `PF_RAIN` as ticks and buttons. Play runs the drops; the loop stops on Pause, on another tab, or when the page hides.
8. Done: the Plain tab. `gl.js`, `detail.js` and `loadwatch.js`: each export, how many toys import it, and the toys that skip an export most others import.

## Open for Tom

1. Settled: a new `modlab/`.
2. Built: `glow`, `grade`, `output`, `daytime`, `clouds`, `smoke`, `precipfield`, and the plain modules.
3. A tweak in the lab is a lab value only. A new default in a module goes through its own bean and Tom's yes, per `shared/AGENTS.md`. Keep that rule?

## Phase 2: every module, toy-desk chrome

Tom, 2026-11-29: "keep impvoing mod lab to ensure we got all -- also match style with the rest of toy bench -- this is a serious development lab piece".

### Gaps: shared modules with no tab or row

Users from `docs/inventory-stack.json`.

| Module | Users | What it draws | Proposed home |
|---|---|---|---|
| `flare.js` | 12 | Lens flare: veil, orb, streak, ghosts; `FLARE_BUOY` | Card (Post) |
| `sky.js` | 12 | Sky by direction, stars, height haze; `skyAt(hour)` | Card (Sky) |
| `glassrain.js` | 10 | Rain on a pane, pane fog | Card (Weather) |
| `bokeh.js` | 7 | Disc bokeh, golden-angle taps | Card (Post) |
| `water.js` | 7 | Swell, chop, Fresnel, glitter | Card (Matter) |
| `wetglass.js` | 7 | Beads, runs, fog, scattered view | Card (Weather) |
| `precip.js` | 5 | Screen rain and snow, three depths | Card (Weather) |
| `environment.js` | 4 | The runner: every bundle in one frame | Card (Weather), last: it composes the others |
| `weather.js` | 4 | One value `k` drives the bundles | A `k` slider on the Weather cards |
| `air.js` | 1 | Single-scatter air in km, Earth shadow | Card (Sky) |
| `fire.js` | 1 | three.js WebGPU fluid volume | Row only: it needs three.js; the row links Fire |
| `rocket.js` | 2 | three.js model and flame | Row only, same reason |
| `glsl-prune.js` | 5 | No picture | Row |
| `stim.js`, `intro.js`, `signal.js`, `signal-tray.js`, `access.js`, `favicon.js` | 176 | The shell | Rows; each links its bench (the desk's Intro tab, `accesslab/access.html`) |

Covered today: glow, grade, output, daytime, clouds, smoke, precipfield; rows for `gl.js`, `detail.js`, `loadwatch.js`.

### Restyle: the toy desk's chrome

The lab links `../accesslab/desk.css` for its tokens and Bar v3 words: no copy. Modlab keeps its own script.

| Part | Today | After |
|---|---|---|
| Bar | Pill tabs in the side panel | One sticky bar, as the desk: ‹ module › (a picker, grouped Post, Sky, Weather, Matter, Plain), then More for links |
| Facts line | None | Under the bar: file, users, copies, at run time |
| Controls | 84 px label, slider, value | The desk's control grid: a 48 px slab-caps label column, one row per concern, Bar v3 words for choices |
| Rows | Rounded boxes, Gabarito 13 px | Hairline rows, slab caps heads (`.hd`), Gabarito 16 px body, the desk's oklch 275 palette |
| Picture | Canvas left, panel 340 px right | Same split; the canvas carries the desk's corner strip for its readouts |

### Build order, one visual change at a time

Tom looks at each step live on his 8000 tab before its commit.

1. R1: tokens and type from `desk.css`.
2. R2: the bar and the module picker.
3. R3: the 48 px control grid.
4. R4: users, copies and exports as hairline rows.
5. Then one new card per step: flare (done), sky, bokeh, water, glassrain, wetglass, precip (with `weather` k), air, environment.
6. Then the plain rows: `glsl-prune`, the shell six, `fire`, `rocket`.

### Open for Tom

1. Link `desk.css` from accesslab, or copy its tokens into modlab?
2. Card order: by users (flare and sky first), as proposed?
3. Fire and rocket as rows only, or a three.js card each later?

## Phase 3: one lab, FX lab

Tom, 2026-11-29: "Yes, merge into FX lab". FX lab draws most modules already, and draws them better. Modlab's cards would repeat it.

| From modlab | Goes to FX lab as |
|---|---|
| Toys, read values, own copies (`stackaudit.mjs`) | A Toys fold under each card; data in `fxlab/data.json` |
| Ticks on the sliders, Load | Ticks on the FX knobs that are a module argument |
| Daytime, Clouds, Smoke, Precipfield cards | New FX cards, one per step |
| Plain rows (`gl.js`, `detail.js`, `loadwatch.js`) | A Plain section |
| R1 to R4 desk chrome | Done in FX lab (`stimming-nxz0`): desk.css tokens, the bar with modes as tabs, the control grid, hairline rows |

Build order, one visual change at a time, Tom looks live before each commit:

1. Done: the Toys fold under each FX card.
2. Done: ticks and Load on the knobs that are a module argument.
3. Done: a One module mode (`fxlab/bench.js`) with Daytime, Clouds, Smoke and Precip.
4. Done: a Plain entry in One module: gl.js, detail.js, loadwatch.js, glsl-prune.js.
5. Done: modlab retires. Its page points to FX lab; `tools/stackaudit.mjs` writes only `fxlab/data.json`.

Done: modlab's fuller knobs are in One module: Glow (Cap, Levels), Grade (inner edge, RGB tint), Output (curve choice), Flare (Veil, Streak, Ghosts, `flBuoy`).
