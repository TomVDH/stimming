---
# stimming-nmrb
title: 'Planetarium: hold the spin and showcases from the cards, for every world'
status: todo
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T02:36:31Z
updated_at: 2026-12-14T20:13:10Z
parent: stimming-f492
---


Tom, 2026-12-07: 'the click and hold the time compression to hold planet rotation (to view clouds) is only restricted to earth, venus, jupiter, saturnus at this time. make a bean or add item to devise way to integrate this into UI (or to have showcases from the info / article cards) that can trigger camera cuts, space weather or easter eggs'.

Two parts. Tom decides the look and the controls before any build (rule 4); a change to the bar or the cards touches shared UI, so it needs Tom's yes first.

## Checklist

- [ ] Find where the hold-the-time-button rule lives and why only Earth, Venus, Jupiter and Saturn have it; list the worlds that lack it (every other world, and the moons)
- [ ] Propose how every world, moons included, gets a hold to view its clouds or ground with the globe still (the clock and winds keep running, as Dev > Turn > Globe does)
- [ ] Propose "showcases" reached from the info card and the article: one row per world that triggers a camera cut, a space-weather event or an easter egg
- [ ] Inventory what exists to trigger: cuts per world (`view/cuts.ts`), taps (`stimming-vwtw`), weather (`stimming-dgwq`), eggs (`stimming-r01v`)
- [ ] Mock-ups for Tom (where the entry sits, what it says; copy through articulate); Tom picks
- [ ] Build the chosen way, one world at a time; Tom judges each live

## Notes

- Keep the bar work apart from `stimming-p7lf` and `stimming-q4zm` (the grouped cameras and the tray): they own `ui/bar.ts`.
- A trigger must respect reduced motion, and idle pages do no per-frame work.
