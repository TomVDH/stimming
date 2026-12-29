---
# stimming-oasg
title: 'Environment: a layer pass can say when it draws nothing'
status: completed
type: task
priority: normal
tags:
    - toy:tornado
created_at: 2026-11-29T07:31:25Z
updated_at: 2026-12-14T20:13:14Z
parent: stimming-dwwg
---


Faults F3 and F4 in docs/plans/render-assessment.md. Tom, 2026-11-29, asked for shared/environment.js: "Yes, edit it".

The runner draws every layer pass full screen each frame. Tornado alley has passes that draw nothing most of the time: the sky march once the storm pass runs, cars, debris, tree flights.

Change: a pass may carry on: () => boolean; the runner skips its draws while it answers false. A pass with no on draws as before. Only Tornado alley uses layer passes.

- [ ] The runner honours on
- [ ] Tornado alley: predicates for passStorm, the three car passes, debris, tree flights
- [x] Same picture with the skips on and off, pixel for pixel
- [ ] Tom checks it live

## Summary of Changes

- `shared/environment.js`: `passOf` keeps a pass's `on`; the layer loop skips a pass while `on()` is false.
- `tornado/main.js`: `when(pass, f)` adds the rule. passStorm draws only until the storm pass runs. The three car passes draw with a live vehicle (`uVehB.x > 0`, the shader's own test). Debris draws with a throw in `dmg.deb`; tree flights with one in `trees.fly`. `__qa.passAll(true)` draws every pass.
- Check, held clock, 900 x 700, skips on against `passAll`: 0 pixels differ when idle (10 draws skipped), with the pickup far, near, and with the chasers. No GL error. Debris and flights were not live in the check; their rules mirror the shader's own early exit.
- Speed is not timed: the pane was hidden. Tom checks it live.
