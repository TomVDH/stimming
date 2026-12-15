---
# stimming-ptuz
title: 'Shell: one toyLoad() call for a toy''s load (ready, failure, stall, steps, busy)'
status: in-progress
type: feature
created_at: 2026-12-15T01:27:21Z
updated_at: 2026-12-15T01:27:21Z
---

Tom, 2026-12-14, on the pre-load audit (docs/plans/preload-audit.md, stimming-orbp): picked 'One toyLoad() in the shell'. A shared/ change: Tom's yes is that pick.

- [x] toyLoad() in shared/stim.ts: starts the intro with the shell's own ready; step, breathe, ready, fail, extras, busy
- [x] One failure path: the .fail line shows and the intro lifts at once; uncaught errors go there until ready
- [x] A stall timer in place of the cap; hidden-tab time does not count
- [x] Check in the Browser pane
- [x] Docs: docs/standards/code.md, shared/AGENTS.md, docs/plans/preload-audit.md
- [x] Tom names the first toy to adopt it (the audit proposes Star Chart)

No toy changes in this bean. Each toy adopts in its own bean.

## Notes

- Stall is 10 s of visible time (the audit guessed 6 s); a toy passes `stall` to change it. A late `ready()` after a stall hides the fail line.
- `fail()` does not hide the controls: the bar has no shared off state. Open.
- Checked in the pane with `intro: false`: steps, ready, fail, stall, late ready, an uncaught rejection, busy. Not checked: the path that starts the intro, and a hidden tab.
- First toy: Star Chart (`stimming-jhy7`).
