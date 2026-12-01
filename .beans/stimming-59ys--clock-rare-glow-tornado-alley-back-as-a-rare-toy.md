---
# stimming-59ys
title: 'Clock: rare glow; Tornado alley back as a rare toy'
status: completed
type: task
created_at: 2026-11-30T22:09:46Z
updated_at: 2026-11-30T22:09:46Z
---

Tom, 2026-11-30: "if a rare toy is revealed there will be a subtle accent glow behind the toy in the main menu dial; it will disappear after 3 s" and "lets bring tornado alley back as a rare one too".

- [x] shared/menu/dial.js and dial.css: a soft glow in the toy's ink behind a rare toy, 3 s, then removed
- [x] Tornado alley: main shelf again as number 67, beta, version 1.5, rare
- [x] The Lab label is off the intros of Tornado alley and Gas giant dive
- [x] Docs: docs/menu.md, README
- [x] Check in the pane

## Summary of Changes

A rare toy gets a .sm-rare glow in its ink when it is dealt: in 0.5 s, held, out by 3 s, then the element is removed. Reduced motion holds it still and cuts it at 3 s. Checked in the pane with ?toy=gasgiant and ?toy=tornado: the glow shows, and it is gone after 3 s.
