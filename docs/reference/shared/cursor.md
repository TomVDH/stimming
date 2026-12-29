# `cursor.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The drawn Signal Stim cursor, on trial across the project (Tom, 2026-12-14; bean `stimming-auhu`).
- `stim.ts` and the menu load it; it has no import.
- The pick is a set of constants at the top: Split, Shard, Flip, 12 fps, size 1.1, Split above 50 px a second; the Shard is 4 wide at its back; pick and hover split it by one straight cut (CUT 26), loading and off nest their square in a notch in its back edge; one gap (3.75) for both; pick and loading take a soft grey root (Tom, 2026-12-14: "our current pane controls are the new default").
- It hides the system cursor and reads each element's own CSS `cursor` to choose a state, so a toy sets `cursor` as before.
- Only fine pointers get it.
- `cursorlab/` holds the full trial set.
