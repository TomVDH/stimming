# `system-wetpane.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The Wet pane (stimming-fl76): `makeWetPane({ weather, from, rain, speed, wetIn, dryOut, side, rates, reduce })`.
- It gives `paneWet` (the pane rain, eased: fast up, slowly down) and `paneSpeed` (the wind's speed, or the toy's own, in m/s).
- `join({ glass: wetGlassMotion() })` steps the analytic pane's flow; `join({ wetglass: sim })` advances the simulated pane in drops a second.
- `rain` is the toy's own rain on the pane (a tunnel, a spray).
- It imports no effect.
