# `slowtv.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Slow TV (Tom, 2026-12-13; bean `stimming-ry2h`): a left-alone toy goes `active`, `calm` (20 s), `settle` (at 10 min, a 20 s run-out), `sleep`.
- `slowTV({ toy, ... })` gives `state`, `calm` (drop strobes and flashes), `level` (sound factor: 1, calm factor, 0), `outMs` (ms into the run-out), `running()`, `touch()`, `jump()`, `devRows()`; hooks `onCalm`, `onSettle`, `onSleep`, `onWake`.
- It has no per-frame work: timers, and input listeners (pointerdown, keydown, wheel, drag).
- A hidden tab or an off-screen stage freezes the clock.
- No reduced-motion case: the toy keeps its own reduced look.
- Halfway to calm, a held nudge warns once per visitor.
- Each calm shows a soft "Slow TV on" nudge.
- Values: options, then `toys.json` `slowtv: { calmMs, sleepMs, notice }`, then `FX_PRESETS[toy].slowtv`, then Dev rows.
- Rain on glass is the reference.
- Its card is `accesslab/slowtv.html`.
