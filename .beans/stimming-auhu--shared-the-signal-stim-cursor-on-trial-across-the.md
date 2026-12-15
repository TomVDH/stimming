---
# stimming-auhu
title: 'Shared: the Signal Stim cursor on trial across the app'
status: in-progress
type: task
created_at: 2026-12-14T10:00:32Z
updated_at: 2026-12-14T10:00:32Z
---

Tom (2026-12-14): 'get the current default selection ( read values from pane) as the new trial default curso ACROSS APP -- do so now'. His message is the yes for shared/ and the menu (rule 3).

The pick, read from the cursor lab pane: ST-05 Split, SH-04 Shard, LD-03 Flip, click None, morph Blend in 3 frames, 12 fps, size 140 percent, Split above 475 px a second.

- [x] shared/cursor.js: the lab engine for this pick, one file, no import
- [x] It reads each element's own CSS cursor and maps it to a role
- [x] shared/stim.ts and the menu load it
- [x] Checked on toys and the menu in the Browser pane
- [x] Docs: DESIGN.md Cursors, shared/AGENTS.md Files
- [x] Long frames hand back to the system cursor: four frames over 24 ms; back after 90 frames under 20 ms; the watch runs only while the pointer is in use (Tom, 2026-12-14, from the Bar v4 chat, on Prism in View: Waves)
- [ ] Tom checks Prism, View: Waves, with a drag
- [x] A page starts on the system cursor; the drawn one takes over after load and 20 short frames, with its entry; a fault in the setup leaves the system cursor on (Tom, 2026-12-14, from the Bar v4 chat)
- [ ] Tom checks the load on Star Chart, Planetarium and Prism
- [ ] Tom judges the trial

Open after this: a Cursor group in shared/devrows.js; the lab and shared/cursor.js hold the engine twice.

- [x] Size 1.1 and Split above 50 px a second (Tom, 2026-12-14: 'size 110, split above 50 px/s for now'); blend 3 and 12 fps were already the pick
- [x] The lab pane's shapes (Tom, 2026-12-14: 'our current pane controls are the new default'): Shard width 4; pick and hover split by one straight cut at x + y 26; loading and off nest a 7 unit square in a notch in the back edge; one gap 3.75; soft grey on pick and loading; checked on Pop field
