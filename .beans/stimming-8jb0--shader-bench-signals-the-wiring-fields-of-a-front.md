---
# stimming-8jb0
title: 'Shader bench: signals, the wiring fields of a front, and the Sky and weather system'
status: completed
type: task
created_at: 2026-12-25T02:12:33Z
updated_at: 2026-12-25T02:12:33Z
parent: stimming-sluc
---

Steps 2 to 5 of the Shader bench plan (stimming-sluc).

- [x] docs/standards/shared-fx.md: How modules connect (Signals, front fields, Systems, Module shape, WebGPU first), and the card layout
- [x] shared/signals.ts; role, takes, gives, partners, needs in FxSpec; FxSystem
- [x] Fronts tagged: daytime, weather, clouddeck, sea, precip, glass
- [x] shared/system-skyweather.ts: makeSkyWeather(), systemRows()
- [x] tests/system-skyweather.test.mjs; wiring rules in tests/fx-standard.test.mjs

## Summary of Changes
A system file imports no effect, so modules stay optional. Drivers (dayClock, makeConditions) are passed in. Any subset of modules joins; the test runs all 16 subsets. 29 cards owe a role (the OWED list in the test). Not built yet: the Wiring tab and the Systems view on the bench. No toy uses the system yet.
