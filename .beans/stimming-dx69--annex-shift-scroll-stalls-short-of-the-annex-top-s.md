---
# stimming-dx69
title: 'Annex: Shift scroll stalls short of the annex top; Shift scroll nudge 2 s after load'
status: in-progress
type: bug
created_at: 2026-12-15T02:05:53Z
updated_at: 2026-12-15T02:05:53Z
---

Tom, 2026-12-14: 'when we hit the annex transition the scroll grinds to a halt and is very unwieldy -- there's a bug there'; 'all toys that require shift scroll will get the nudge 2s after load'; the annex transition 'can use a slight clean up too - 3 vars'.

- [x] The first scroll stops at the annex's own trigger point (shared/heavyscroll.js, shared/annex.js). Cause: the stop was read mid-transition, a few pixels short of the annex's `travel`, so the entry waited. The annex now gives the stop in `data-ax-stop`. Pane, Wind map: arrival in 1.5 s, was 7.5 s
- [x] Toys that keep the wheel show the Shift + scroll nudge 2 s after the intro. heavyscroll.js notes each non-passive wheel listener (`__stimWheel`); annex.js shows the line when one is on the stage. Pane: Galaxy shows it, Wind map does not
- [ ] Tom checks both on a real wheel
- [x] Three clean-up options for the annex transition; Tom picked 2, the carried finish
- [x] Carried finish: past four fifths the page walks to the annex in 0.9 s at most (`ax-carry`); the hold ends 0.8 s after arrival. Pane, Wind map, scripted turns: walk 0.8 s, hold 0.8 s, then free
- [ ] Tom checks the carried finish on a real wheel
- [x] The entry after the pixel emblem runs at twice its first pace (Tom: 'can be sped up'): emblem 0.4 s, title 0.3 s, lines from 0.733 s, two frames a line; the hold ends at 0.4 s
- [ ] Tom checks the faster entry
