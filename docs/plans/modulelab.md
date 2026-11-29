# Module lab: tune each shared module against the toys that use it

Status: done, every step built · Bean: `stimming-eard`
Data: [inventory-stack.md](../inventory-stack.md).

## Goal

Tom tunes each shared module's look live. He sees, for every toy that uses the module, the values that toy passes, and whether the module's knobs reach them.

## Where it lives

A new lab, `modlab/` (Tom, 2026-11-28: "New modlab instead"). `fxlab/` keeps its cards and "Check a copy".
`glasslab/` stays the rain-on-glass A/B bench. `barlab/` and `introlab/` stay the shell benches. No file in `shared/` changes.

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
