---
# stimming-i5ra
title: 'Shader bench: a wet signal from the Weather driver; Wet ground joins Sky and weather'
status: in-progress
type: task
created_at: 2026-12-25T08:41:32Z
updated_at: 2026-12-25T08:41:32Z
parent: stimming-sluc
---

Tom, 2026-12-25: "Add it and join".

- [x] makeConditions() holds how wet the ground is: it wets fast and dries slowly
- [x] wet stands in shared/signals.ts; the Weather front gives it; the system core hands it on
- [x] Wet ground is a module of Sky and weather; its front takes wet, rain and time
- [x] Tests and docs
- [ ] Transit hub reads the driver's wet (its own chat)

## Summary of Changes

- `makeConditions()` gives `wet`: it follows `soak(rain)`, up in 5 s and down in 12 s (`wets`, `dries`); `set({ wet })` places it at once. The numbers are Transit hub's own.
- `wet` is a signal; the Weather front gives it; `system.ts` hands it on.
- `wetground` is a module of Sky and weather and joins as a function. Its front takes `wet`, `rain` and `time`.
- Seen in the pane: the Wet ground card's Wiring tab shows the three signals from Weather and the system's code.
- Open: Transit hub still keeps its own wetness in `transit/src/weather.ts`. Its chat moves it to the driver.
