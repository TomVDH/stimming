---
# stimming-aut0
title: 'Shell: access gates off until the access switch is on'
status: completed
type: task
priority: normal
created_at: 2026-12-07T04:07:26Z
updated_at: 2026-12-07T04:12:44Z
parent: stimming-0cau
---

Tom, 2026-12-06: "can we fuckign turn off access gates for now -- we need to first redo our entire accessiblity thing" ... "if that swithc is on -- we will get gates".

- [x] shared/access.js: gatesOn() reads stimming.access; only "on" opens gates
- [x] shared/intro.ts: the pre-play gate asks gatesOn() first
- [x] Nothing writes stimming.access yet, so gates are off for everyone
- [x] Pane check (Fireworks: no gate by default; gate with stimming.access = on) on Fireworks, commit
- [x] The footer switch that sets it: the accessibility redesign session

## Summary of Changes

Tom, 2026-12-06: fold reduced motion into Access; "Yes, build it"; "Yes, commit".

- The footer Motion switch is now Access: the universal access figure, the word, a 1/0 switch (`accessToggle()` in `shared/motion.js`; menu dial and `pagefoot.js`).
- On writes `stimming.access` = `on`: gates open, and `motion-boot.js` runs the site in reduced motion. An old `stimming.motion` = `reduce` moves to Access on.
- `intro.ts`: only a stored Calm skips the gate, so the Access reduced motion does not.
- Pane check: menu switch on and off; Fireworks gate with Access on, none with it off.
