---
# stimming-aut0
title: 'Shell: access gates off until the access switch is on'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T04:07:26Z
updated_at: 2026-12-07T04:08:00Z
parent: stimming-0cau
---

Tom, 2026-12-06: "can we fuckign turn off access gates for now -- we need to first redo our entire accessiblity thing" ... "if that swithc is on -- we will get gates".

- [ ] shared/access.js: gatesOn() reads stimming.access; only "on" opens gates
- [ ] shared/intro.ts: the pre-play gate asks gatesOn() first
- [ ] Nothing writes stimming.access yet, so gates are off for everyone
- [x] Pane check (Fireworks: no gate by default; gate with stimming.access = on) on Fireworks, commit
- [ ] The footer switch that sets it: the accessibility redesign session
