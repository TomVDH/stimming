# `signal-doors.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Bar v5 (Tom, 2026-12-14; bean `stimming-gvm4`): `doorsBar(layer, bar)`, loaded by `signal.ts` for every bar.
- Trays as one tray with doors, group doors in a tray, columns in Settings and How to play, the narrow-stage corner.
- Its rules are the Bar v5 section of `signal.css`.
- `nudgeLive(icon, { now, cls, touch })` in `nudge.ts` is the live nudge line; the catalog clock and zoom rail use it.
