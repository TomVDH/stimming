---
# stimming-a5rs
title: 'Controls: standard and sensible controls'
status: todo
type: epic
priority: normal
created_at: 2026-11-17T08:18:27Z
updated_at: 2026-12-06T07:50:26Z
---

Tom, 2026-11-17: "we may as well make a bean to fully vet all controls per toy and ensure we have standardized controls where relevant".

Vet the controls of every toy, one toy at a time, against the bar standard. Where a control has a standard part or a shared verb, the toy uses it. A toy that needs a change gets its own child bean; this bean changes no toy.

## What to check on each toy

Rewritten for Bar v3 (Signal Stim) on 2026-12-05, bean `stimming-lvkh`. Checks 1 to 5 keep Tom's rules of 2026-11-17. Checks 6 to 8 name the Bar v3 parts that replace Bar v2's key strip, the bar lab and the lab's contrast fix. Spec: `docs/plans/bar-v3.md`.

1. Every control is one the toy needs. Cut what nobody uses.
2. The bar holds five visible controls at most: one choice, three actions, one slider. The rest lives in Settings. A bar with no control is allowed; Tom decides per toy if one row moves to the bar.
3. Verbs: `+ Noun` adds, Shuffle randomizes, Clear empties, Reset returns to the start. With Clear on the bar, Reset sits in Settings. An own verb is one literal word.
4. Settings holds what a player wants. Tuning for builders sits in Dev (`?dev`), in groups.
5. Labels: one or two words, and the same word for the same thing across toys.
6. How to play: the toy passes `help`, one instruction per row, verb first. Every action key and option key has a row. A row says click or drag, never tap or swipe; the shell gives the touch word. `node tools/helpcheck.mjs` reports each break.
7. The toy changes the bar only through its handles: `hidden`, `disabled`, `pressed` and `label` on `ui.action(verb)`, and `ui.cover()` for space. A toy may style its own icon inside a label. It never changes the bar's own parts. It may set a bar colour only when the held pick still reaches 4.5:1. Check the real page at 1280 px, 375 x 812 and 812 x 375 (Tom, 2026-12-05: "Yes, keep and reword").
8. Contrast: the shell takes a held pick's fill and text from the accent's stops (`setAcc` in `shared/signal.js`), so the text reaches 4.5:1. A toy that sets `--acc-*` on the bar must still reach 4.5:1.

## The first ten (Tom confirmed, 2026-11-17: "Yes, these ten")

Tom, 2026-11-17: "earmark 10 toys that will receive the new bar -- concurrently -- we will redo their controls and menus and ensure it's clean and neat".

The ten cover every control pattern in the shell and hold Tom's own picks. Each gets the Signal bar and a redo of its controls in the same pass. Each has a child bean under this epic. The Signal bar in the shell (`stimming-hvtr`) is done; eight of the ten beans are completed.

| # | Toy | Why it is in | First read of what to redo |
|---|---|---|---|
| 1 | `cauldron` | Tom named it. Grouped list, slider, Dev rows. | `+ Thing` beside an Add list: say once what adds. Eleven Dev rows need groups. |
| 2 | `trainride` | Tom named it. Stepper choice, a long Time row, toggles. | The own verb Line. Time has many values in one row. |
| 3 | `railgun` | The largest menus: grouped Settings, 56 Dev rows. TypeScript. | Sight and Reset on the bar. Dev needs an order a builder can scan. |
| 4 | `galaxy` | The reference port. A list of 16 options. | Little: confirm the list's order and the two streak sliders. |
| 5 | `window` | The fullest bar: five controls, seven Settings rows. | Dim, Light and Cozy look like three states of one thing: one choice may hold them. |
| 6 | `fire` | S tier. Stepper, slider, segments. | Reset is the only action on the bar; it may belong in Settings. |
| 7 | `eyes` | S tier. Actions only. | Shuffle, Shake, Blink: check each earns its place. |
| 8 | `prism` | S tier. Add and Clear with a stepper. | Little: the Light stepper's names. |
| 9 | `bubbles` | A held action (Blow). Shader-rich. | It has no key strip, so How to play is empty. |
| 10 | `frietkot` | The empty bar: every control sits in Settings. | Decide whether one of its six rows belongs on the bar. |

Alternates, if Tom swaps one: `windmap` (five on the bar, own verbs Isobars and Fronts), `pendulum` (own verbs Release, Stop, Iso), `pins` (S tier, simple), `lava` (a held Shake).

Since 2026-11-30 every toy page passes a `bar` spec (`stimming-x2mg`).

## Bar v3 check of 2026-12-05

A static read of each toy's `bar` spec (bean `stimming-lvkh`). 147 of 148 toys pass a spec. Benelux (Border run) runs Train ride's code and bar. Walker and Beer build part of their bar in code; open them to see it. Checks 1 and 4 and the three page sizes need a person; this read does not cover them.

| Check | Toy | What breaks |
|---|---|---|
| 2 | fidget, snow, tarpwrap | Done (Tom, 2026-12-05: "Yes, apply all"): Shuffle on Fidget board, Shake on Snow globe, Rain moves from Settings to Leaky condo's bar. |
| 2 | albedo, beiaard, crossing, salmonrun | Passes: the bar stays empty. A view to watch, a keyboard instrument, a toy that is a button, a view with only Dev rows. |
| 3 | ascent | Restart: the shared verb is Reset. |
| 3 | window | Cozy quiet flight: three words. |
| 3 | soap, forge | New bar: two words. |
| 3 | tvtree, observatory, spillway, tesseract | Lights out, Look through, Open all, Inside out: two words. |
| 3 | balloons, bubbles, cauldron, window | Let go, Pop all, Throw out, Wing light: two words, each applied on Tom's yes. |
| 5 | pool, window, railgun, trainride, tornado, foghorn, jethover | Time of day: three words. Trainride took it on Tom's yes, to match Window seat. |
| 5 | trainride, windmap, starchart | Rain on glass, H and L marks, Black hole detail: three words or more. |
| 6 | washer, ladder, windtunnel, schlieren, lichtenberg, steelwool, calaeno, salmonrun, flarestack | No help rows. |
| 6 | tarpwrap, drone | Help is built in code; the check cannot read it. |
| 6 | balloons | A `tap` row hides on a desktop. It is touch-only on purpose (`stimming-hc7k`). |
| 7, 8 | scope | Passes. Sets a teal bar colour on purpose; the held pick measures 14.3:1. |
| 7 | domino, pendulum, pool | Passes. Each styles its own icon inside a label. |
| 7 | prism | Passes. Hides the tray and its glass while a piece is carried, so the table shows; the drag lives on. |

Tom, 2026-12-05: "Keep the rules". Checks 3 and 5 stand as written. The labels in the rows for checks 3 and 5 change, also the ones that came in on Tom's yes. Each new word needs Tom's yes before the edit.

## State of the first ten on 2026-11-17

Each toy runs Bar v3 on `feature/stimming-hvtr`, and each has its copy applied on Tom's yes. No toy is signed off; only Tom signs off. No toy was played by hand, and no real touch screen is checked.

| # | Toy | Bean | What changed most |
|---|---|---|---|
| 1 | `cauldron` | stimming-u2in | + Ingredients, Throw out, Heat; Dev rows in groups |
| 2 | `trainride` | stimming-1bwk | Swiss red and white; Route, Time of day, Weather change |
| 3 | `railgun` | stimming-o4nv | Aim: Auto, Manual; Shot: Single, Salvo; Reset shows only after a kill |
| 4 | `galaxy` | stimming-0ix6 | Objects, Black hole, Speed |
| 5 | `window` | stimming-8sfe | Wing light; Settings in three groups; three rows on a phone |
| 6 | `fire` | stimming-i3il | Size, Fuel; Reset in Settings; the salts keep their colour dots |
| 7 | `eyes` | stimming-npnu | No control changed; eleven help rows; a circle drawing |
| 8 | `prism` | stimming-vgcj | The Pieces palette is a Bar v3 sheet, tap or drag |
| 9 | `bubbles` | stimming-qazn | Pop all; a drawing for a pointer move |
| 10 | `frietkot` | stimming-i0ey | Weather on the bar; Neon colour; Settings in two groups |

## All the other toys (Tom, 2026-11-17)

Tom, 2026-11-17: "also proceed with all the toys -- subagetns for all -- per 5".

- 77 toys have a bar spec and were not on Bar v3. They go in batches of five, in the order of `toys.json`, one subagent for each toy.
- A subagent makes one edit, `signal: true`, and writes a review as a proposal. It changes no word. The brief is in the session's scratch folder; its rules are the ones in the ten beans.
- The main session checks each batch on the real page, commits, and puts the five proposals to Tom. A copy change still waits for Tom's yes.
- 26 toys have no bar spec, so Bar v3 has nothing to draw there: oilslick, foil, eastvan, postcard, frost, gears, glow, harmono, cube, marble, flock, musicbox, viaduct, orbits, plasma, sequin, slime, snow, top, flap, harp, subway, tesseract, windfarm, sand, zipper. Each needs a Bar v2 port first.

| Batch | Toys | State |
|---|---|---|
| 1 | morpher, pop, fidget, domino, pins | Switched; proposals written |
| 2 | kaleido, ferro, neon, magnet, soap | Switched; proposals written |
| 3 | glass, chladni, pendulum, pool, putty | Switched; proposals written |
| 4 | scope, walker, rain, tvtree, balloons | Switched; proposals written |

Tom, 2026-11-17, on batches 1 to 3: "Yes, apply all". The apply runs by subagents, five toys at a time; "Yours" stays on Domino Day.

## The rollout plan (2026-11-17)

Tom, 2026-11-17: "this cannot take so long to just replace and integrate a new bar per toy", then "Bar + copy, slow -- make a plan pelase so integration is easy".

The plan is `docs/plans/bar-v3-rollout.md`: two lanes. Lane 1 switches the 57 toys left by script, once. Lane 2 does the copy, one subagent run for each toy, five at a time. It waits for Tom's ruling on its four decisions.

Batch 1's copy is applied (Morpher, Pop field, Fidget board, Domino Day, Pin art); each page passes at three sizes. Batches 2, 3 and 4 hold proposals.

## Band 1 (2026-12-05)

Tom, 2026-12-05: "standardizing controls and making available controls more sensible". This epic is band 1 of the six bands. Bean audit, 2026-12-05: https://claude.ai/artifact/UtHARbMShUAbT5fPk9fLKd

Applied 2026-12-05 (Tom: "Yes, apply all"): every label in the rows for checks 3 and 5 changed, one child bean and one commit per toy. Two commits carry a placeholder message: d2334130 "test" is Ascent (stimming-5y2q), c5d670e6 "x" is Observatory (stimming-plas). Each was checked on localhost:8000 in the in-app pane: the new word shows and the console is clean. Not played by hand; no phone sizes.

## Scope rule (Tom, 2026-12-06)

Tom: "lab toys are EXCLUDED from band work except the slate". A controls sweep covers main-shelf toys and Slate toys (`"slate": true` in `toys.json`) only (`docs/standards/process.md`). The next sweep skips every other Lab toy.

The 2026-12-05 pass touched ten non-Slate Lab toys: ascent, forge, spillway, ladder, calaeno, salmonrun, geoboard, eventhorizon, drone, piwalk. Those commits stay as they are. Tom decides.

Tom, 2026-12-06, on the band changes already made to non-Slate Lab toys (ten from this epic; Phaeton, Zipper and String harp from 3s8z): "Keep them".

## Rulings (Tom, 2026-12-06)

Tom accepted every recommendation of the controls audit (https://claude.ai/artifact/79W3ZNi7UPdVS4Ums2Ce44). The rules are in `docs/standards/code.md`, section Controls.

| # | Ruling |
|---|---|
| D1 | Reset is always in Settings; the bar shows it only after a change (`stimming-3gjv`) |
| D2 | R is Reset, C is Clear, S is Shuffle, on every toy |
| D3 | Small extras may stay keyboard-only; a key that changes what the toy is gets a bar route |
| D4 | Digits pick the choice options on every toy with a choice |
| D5 | A shell key handle; the gate takes every key (`stimming-k3yh`) |
| G1 | The gate is lighter and unboxed (`stimming-q5bo`) |
| G2 | The gate covers strobe toys only (`stimming-q5bo`) |

