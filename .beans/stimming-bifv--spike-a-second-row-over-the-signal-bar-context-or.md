---
# stimming-bifv
title: 'Spike: a second row over the Signal bar (context, or labels)'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-14T07:16:18Z
updated_at: 2026-12-15T00:10:09Z
---

Tom, 2026-12-13: 'can we do a probe to barv3 and have a second bar above (not a menu or object tray) contextually -- or -- labels for the diff menus etc -- wanna experiment'. Probe only, behind ?row2. Not a change to the bar.

- [x] Probe: labels over the controls (?row2=labels)
- [x] Probe: contextual row (?row2=context)
- [ ] Tom picks or drops

## Status

Probe committed so the ?row2 hook on main resolves. Current look: one bracket per control left of the //, name centred, straight ends; shows only while a control left of the // is pointed, focused or open; a control that already says its name gets no label. Tom has not picked a final look.

## Labels and entry (2026-12-14)

Tom: 'lets expose all -- per toy we'll do edits to labels or hide them -- if a controls name equals its group -- that's a good auto rule not to have them'. Every left control gets a label unless its text equals the name; a toy sets rail (a name, or false). The rail waits 14 frames after each bar arrival; the first arrival shows it whole for 3 s, then fades (Tom: 'we see a split flash of the rail context when the bar enters').
