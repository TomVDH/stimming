---
# stimming-hs3r
title: 'Catalog clock: the turn rate line takes the nudge voice'
status: in-progress
type: task
priority: normal
created_at: 2026-12-15T00:56:58Z
updated_at: 2026-12-15T01:04:04Z
---

Tom, 2026-12-14, on Star Chart: 'the turn rate notice can benefit from the nudge display'. shared/catalog/clock.css, uncommitted: Slab 800 14 px caps at full ink with the 3.5 px dark edge, an 18 px dial; place and timing unchanged. This replaces the faint rail voice of 2026-11-25. Planetarium uses the same clock and takes the change. Seen on Star Chart in the pane. Not done: the nudge's flash-box arrival beats; Planetarium check.

Tom, 2026-12-14: 'Yes, build it' (a live nudge kind; the turn rate line moves onto it).
- shared/nudge.ts: nudgeLive(icon?) gives { show, set(text), hide, on }. One line in the nudge's markup and voice; it lands in ARRIVE and leaves in LEAVE; it takes its ink from the backdrop; it joins the one-line queue; it does not show while a bar menu is open; it is aria-hidden (its words change each second); never stored or counted.
- shared/catalog/clock.ts: makeClock builds the dial svg (class nudge-icon) and one live line; show, tick and hide keep their signatures, so Star Chart and Planetarium need no change. The 12 s stand stays in the clock. clock.css is deleted; the earlier restyle there is dropped.
- Checked on Star Chart: a Turn press makes one .stim-nudge.is-live, boxed at 120 ms (the flash), words count up ('+2 h 45 min' to '+13 h 45 min'), no .cat-clock left, the line goes when a tray opens. Build passes; shared, starchart and planetarium type checks pass.
- Changed: the line now stands at the nudge's place (lower stage), not just over the zoom rail.
- Not checked: Planetarium in the pane, reduced motion, a real nudge and the live line in turn, the line over the zoom rail when both show.
- To do at commit: DESIGN.md Nudge section and shared/AGENTS.md Files row for the catalog clock.
