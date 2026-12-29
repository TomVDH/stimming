---
# stimming-m145
title: 'Window seat: the simulated rain on glass runs on the pane'
status: in-progress
type: task
tags:
    - toy:window
created_at: 2026-12-23T07:19:21Z
updated_at: 2026-12-23T07:19:21Z
parent: stimming-ontp
---

Tom, 2026-12-23: "lets bring in the modern rain on glass shader into this toy too btw"

Tom, 2026-12-13, on the Simulated model: "better than what we have for the train and window seat".

## Facts

- The effect is the shared Wet pane, Simulated model: `shared/wetglass-sim.ts`. Rain on glass is the reference; Train Ride has it (`trainride/src/cabin/wetsim.ts`).
- Before: the Analytic part `shared/glassrain.js`, called in the cabin pass (`window/src/shader.ts`).
- No shared file changes in this bean.

## Checklist

- [x] The pane runs the Simulated model; the Analytic rain code is out of the toy
- [x] Runs race aft and a little down, as the airflow pushes them
- [x] Dry glass looks the same as before; no rain means no extra work
- [x] Day, night, Storm and the wing light look right through the drops
- [x] The effect's Dev rows show in `?dev`
- [x] Checked at 1280 px, 375 x 812 and 812 x 375
- [x] `docs/toys/window.md` follows the change
- [ ] Tom's look

## Notes

- Speed is not measured: the browser pane was hidden, so its timings are void. Tom judges it live.
- The FX lab still lists Window seat under the Analytic Glass rain (`shared/devrows.js`, `DEV_WIRES.glass.window`). That line is now false. The edit needs Tom's yes.
- The toy's wind values stand in `window/src/wetpane.ts`. Their home is `shared/fx-presets.js`, which also needs Tom's yes.
