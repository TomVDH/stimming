---
# stimming-ry2h
title: 'Shared slow TV: idle-to-calm mode, 10-minute timeout, notice'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-14T05:00:19Z
updated_at: 2026-12-14T05:45:54Z
---


Tom, 2026-12-13: yes to one shared slow TV feature. Today four toys have their own copy (debt).

## Exists today (copies)
- Fireworks (stimming-amd4): calm sparse show 20 s after last input, 10 min timeout.
- Lava lamp (stimming-uit8): 10-minute warm idle.
- Leaf shadows (stimming-yvw0): 10-minute timeout, sound tapers low.
- Rain on glass (stimming-1cj0): rain stops 10 min after last input, loop sleeps.

## Asked, not built
- Window seat (stimming-ontp): accelerated real time x20 on shared ToD clock.
- Train Ride (stimming-z6v5): slow TV notice, form open.
- Frietkot, Flare stack, East Van Alley (wires), Cloud bottle: slow TV, 10-minute timeout.

## Scope
- [x] Tom's yes on the spec (rule 3)
- [x] Spec: shared/slowtv module: idle detection, calm phase hook, 10-minute timeout to sleep, sound taper, reduced-motion and hidden-tab rules
- [x] Notice through the shared nudge (stimming-fbak) as a variant
- [x] Per-toy entry in toys.json (slowtv flag, calm delay)
- [x] Dev rows group via shared/devrows.js and presets
- [x] FX lab or access lab card
- [x] Port Fireworks, Lava, Leaf shadows, Rain onto it, one commit each, same behaviour
- [x] Docs: shared/AGENTS.md Files row, docs/standards line

## What the four copies do (read 2026-12-13)

| Toy | Input that counts | Calm starts | Calm does | Ends at | Sound | Reduced motion |
|---|---|---|---|---|---|---|
| Fireworks | pointerdown, keydown (capture); armed only after first input | 20 s | toy fires a sparse show: 1 shell, sometimes 2-5, every 4-10 s; no salutes or strobes | 10 min: show stops | none special | calm off |
| Lava lamp | any touch | none | lamp keeps warm (was 150 s) | 10 min (25 s reduced) | none special | 25 s |
| Leaf shadows | toy's own input | 20 s: sound falls to 20% over 10 s | drift at 30 fps | 10 min, then 2 s fade to sleep | taper to 0.2 | none special |
| Rain on glass | pointerdown, keydown, wheel, drag (capture) | none | rain keeps falling | 10 min: rain stops, drops run out 20 s, loop stops | fade (tau 4 s), context suspends | rain at 45% |

Same skeleton four times: a last-input clock, a calm start, a calm action, a 10-minute end, a sound taper, a wake on input. Only the calm action is toy-specific.

## Spec

Module: `shared/slowtv.ts` (built to `.js` like `stim.ts`). No per-frame work of its own: the toy's loop asks it for state, and it fires callbacks on change.

```ts
const tv = slowTV({
  toy: 'fireworks',           // reads toys.json slowtv + fx-presets overrides
  calmMs: 20_000,             // input-free time before calm (0 = no calm phase)
  sleepMs: 600_000,           // input-free time before sleep (10 min)
  settleMs: 20_000,           // calm-to-sleep run-out, toy finishes its motion
  armOnInput: false,          // true: needs one input before anything starts (Fireworks)
  sound: { calm: 0.2, fadeS: 10 }, // gain factor in calm; fade time
  onCalm, onSleep, onWake,    // toy hooks; the toy's calm action lives in onCalm
});
tv.state            // 'active' | 'calm' | 'settle' | 'sleep'
tv.level            // sound factor 1 -> sound.calm -> 0, eased
tv.running(now)     // true while the loop should keep drawing
tv.touch()          // a toy's own input (slider, tray pick) counts as input
```

States:
1. **active**: input within `calmMs`. Toy behaves as today.
2. **calm**: no input for `calmMs`. `onCalm` once; the toy runs its ambient action (Fireworks' sparse show, Window seat's x20 clock). Sound eases to `sound.calm`.
3. **settle**: at `sleepMs`. Toy stops new events; motion runs out over `settleMs`; sound fades to 0.
4. **sleep**: loop stops (`running` false), `audioKit.rest()` suspends the context. `onSleep` once.
Any input (pointerdown, keydown, wheel, drag-move; capture, passive) or `tv.touch()` goes back to active and calls `onWake`, which restarts the loop.

Rules built in:
- Hidden tab or off screen: frozen, clocks paused (hard rule 10).
- `prefers-reduced-motion`: no special case in the module; slow TV runs the same, each toy keeps its own reduced look (Tom, 2026-12-13).
- No flashes in calm: the module passes `tv.calm` so the toy can drop strobes (Fireworks rule).

Per toy, `toys.json` gains an optional `slowtv` object: `{ "calmMs": 20000, "sleepMs": 600000, "notice": true }`. Absent means the toy does not use slow TV.

Notice: a nudge variant (`stimming-fbak`), `when: 'idle'`, icon `wait` or a new `tv` icon, box hold, shown once per visitor on entering calm: e.g. "Left alone, this keeps playing for 10 minutes." Train Ride's notice is this.

Dev: a `slowtv` group in `shared/devrows.js` (calm s, sleep min, settle s, calm sound, notice on/off, a "Jump to calm" and "Jump to sleep" button for testing). Values persist in `shared/fx-presets.js` per toy, Copy JSON as for Film.

Lab card: `accesslab/` (not fxlab, it is behaviour, not a look): one stand-in loop showing the state, timers at x60 speed, the nudge.

Port order (each its own commit, same behaviour, toy copy deleted):
1. Rain on glass (closest to the full model)
2. Leaf shadows (sound taper)
3. Fireworks (armOnInput, calm show in onCalm)
4. Lava lamp (sleep only, calmMs 0)
Then adopters: Window seat (x20 clock in onCalm), Train Ride (notice), Frietkot, Flare stack, East Van Alley, Cloud bottle.

Docs in the module commit: `shared/AGENTS.md` Files row, `docs/standards/code.md` line "a toy that idles on purpose uses shared/slowtv", toy doc rows on each port.

Size: M for the module and card, S per port.

## Answers (Tom, 2026-12-13)
1. Calm start: 20 s default, per-toy override.
2. Notice: once per visitor at first calm, held box.
3. Reduced motion: same as everyone; no special case in the module.
4. Lab card in `accesslab/`; menu mark later, own bean.

## Questions as asked
1. Calm start: one default of 20 s for every toy? Recommend yes, per-toy override allowed.
2. Notice text and when: once per visitor at first calm, held box? Recommend yes, with the text "Left alone, this keeps playing for 10 minutes."
3. Reduced motion: no calm phase and sleep at 25 s? Recommend yes (matches Lava today).
4. Lab card in `accesslab/` rather than `fxlab/`? Recommend accesslab.
5. Slow TV on the menu: a small mark on toys that have it? Recommend later, with its own bean.

## Progress (2026-12-13)

- Module, Dev group, lab card (`accesslab/slowtv.html`) and Rain on glass port are on main.
- `onSettle` added beside onCalm/onSleep/onWake: the toy needs the start of the run-out.
- Rain change from before: the 10-minute clock freezes off screen and in a hidden tab (spec); the notice shows at 20 s.
- Waits for Tom's check. Leaf shadows, Fireworks and Lava lamp ports wait for Tom's go.

- Tom's go: port all three. Done. Lava under reduced motion now sleeps at 10 min, not 25 s (answer 3).
- Waits for Tom's visual check; adopters are not built.

Tom, 2026-12-13: keep the 10-minute sleep under reduced motion on Lava.
