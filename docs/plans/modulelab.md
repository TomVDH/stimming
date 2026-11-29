# Module lab: tune each shared module against the toys that use it

Status: proposed, waits for Tom's yes · Bean: `stimming-eard`
Data: [inventory-stack.md](../inventory-stack.md).

## Goal

Tom tunes each shared module's look live. He sees, for every toy that uses the module, the values that toy passes, and whether the module's knobs reach them.

## Where it lives

Extend `fxlab/`, not a new lab. `fxlab/` already stacks the shader bundles on one scene, each on a card with sliders, and runs "Check a copy" (a toy's copy against the module, with a difference readout).
`glasslab/` stays the rain-on-glass A/B bench. `barlab/` and `introlab/` stay the shell benches. No file in `shared/` changes.

## What it adds

| # | Part | What Tom sees |
|---|---|---|
| 1 | Users strip | Each card lists the toys that load the module, main shelf first. A click opens the toy in a new tab. |
| 2 | Coverage | Each slider shows a tick per toy at the value that toy passes. A tick outside the slider's range turns red. A click on a tick loads that toy's values into the card. |
| 3 | Copies | Each card lists the toys that hand-roll the module. A click opens "Check a copy" with that toy's copy on side A. |
| 4 | New cards | Bundles with no card today, one at a time: `daytime.js` (sun, moon, key light, lamps, on an hour slider), `clouds.js`, `smoke.js`, `precipfield.js`. |
| 5 | Plain modules | Modules with no picture (`gl.js`, `detail.js`, `loadwatch.js`) get a row each: users and the calls they make. No knobs. |

## Data

- `tools/stackaudit.mjs` learns to read each module's call sites and the literal values a toy passes, for example `bloomChain(gl, { threshold, cap })` or the grade uniforms. It writes them to `docs/inventory-stack.json` under each toy.
- A value the script cannot read (computed at run time) shows as a hollow tick with the toy's name. The lab never guesses it.
- `fxlab/` reads the JSON with `fetch`. It loads no toy code.

## Build order

One step at a time, each shown to Tom before the next.

1. The value reader in `tools/stackaudit.mjs`, for `glow.js`, `grade.js` and `output.js` (the most users).
2. Users strip and coverage ticks on those three cards.
3. The copies list on those three cards.
4. The `daytime.js` card.
5. The other new cards, then the plain-module rows.

## Open for Tom

1. Extend `fxlab/` (proposed) or a new `modlab/`?
2. First modules: `glow`, `grade`, `output` (proposed), or another set?
3. A tweak in the lab is a lab value only. A new default in a module goes through its own bean and Tom's yes, per `shared/AGENTS.md`. Keep that rule?
