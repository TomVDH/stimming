---
# stimming-fl76
title: 'Shader bench: the Wet pane system (plan step 10)'
status: completed
type: task
priority: normal
created_at: 2026-12-26T11:12:08Z
updated_at: 2026-12-26T11:19:31Z
parent: stimming-sluc
---

Tom, 2026-12-26: 'Wet pane'. The fourth system: shared/system-wetpane.ts.

- [x] Survey how toys wire a wet pane by hand
- [x] shared/system-wetpane.ts, its signals and adapters
- [x] Fronts: takes; wiring.js; tools/build.mjs
- [x] Tests
- [x] Docs and references

## Summary of Changes

- `shared/system-wetpane.ts`: `makeWetPane({ weather, from, rain, speed, wetIn, dryOut, side, rates, reduce })`. It gives `paneWet` (the pane rain, eased) and `paneSpeed` (m/s). Adapters: `glass` steps `wetGlassMotion()`; `wetglass` advances the simulated pane in drops a second.
- `signals.ts`: `paneWet`, `paneSpeed`. `glass-fx.ts`: Pane drops takes both; Simulated pane has a role and its takes; the card shows both fronts.
- `wiring.js`: the fourth system; a system card lists only the signals its own system gives; a signal stands once in a diagram.
- `tests/system-wetpane.test.mjs`: 12 tests.
- Standard, guide, weather guide, Files table and both references.

## Survey (14 toys, read-only)

Repeats in two or more toys: storm to pane rain; rain to drops a second (45/320 in Train Ride and Sonder, 30/260 elsewhere); speed to simulated wind, `min(1.6, v / 15)`; wet eases up and dries slower; reduced motion.

## Not in the system yet

- Condensation edge (`patches` of `weather()`): it has no signal.
- Mist easing, and a mist recipe (Beer, Terrarium, Car wash set mist apart from rain).
- Wipes and wipers: input, not a signal.
- The blurred scene behind the pane and glass-space reprojection: drawing.
- The pane heading: `wetGlassMotion()` always leans the runs to one side.
- No toy uses the system yet, and it has no card.
