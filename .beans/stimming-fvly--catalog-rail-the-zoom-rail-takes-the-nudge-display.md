---
# stimming-fvly
title: 'Catalog rail: the zoom rail takes the nudge display'
status: completed
type: task
priority: normal
created_at: 2026-12-15T01:44:18Z
updated_at: 2026-12-15T01:47:32Z
---

Tom, 2026-12-14: 'the zoom bars across deep field and planetary and star chart should also benefit from nudge system'. The rail (shared/catalog/rail.ts) becomes a live nudge line, as the turn clock did (stimming-hs3r): the nudge's beats, ink reading and menu rule. Files: shared/nudge.ts, shared/nudge.css, shared/catalog/rail.ts, shared/catalog/rail.css.
- [x] nudgeLive takes options: at once (no queue), a class, takes a press
- [x] rail.ts on nudgeLive
- [x] Check Star Chart, Planetarium, Deep Field

## Summary of Changes
- nudge.ts: nudgeLive(icon, { now, cls, touch }). now shows at once, outside the nudge queue; touch lets the line take a press and be read; a new line replaces one that still leaves.
- rail.ts: the rail is the line's icon; the zoom's name (the old screen-reader text) is its words. It keeps its 1.4 s leave and its hold under the pointer.
- nudge.css: is-rail stands just over the bar. rail.css: the rail sits in the line's flow; a light stage turns it dark with the line.
- Checked in the pane: Star Chart ('full x1.3', line 327 x 44, 14 px over the bar, leaves after the glide), Planetarium ('near x1.2'), Deep Field ('full x32'). No line while a menu is open comes from nudgeLive.
- Not checked: the deep stretch on Star Chart past x32; a tap on the rail; touch; reduced motion; a light stage.
- Toy docs (docs/toys/starchart.md, planetarium.md, deepfield.md) still describe the rail as before; other chats hold edits in two of them.
