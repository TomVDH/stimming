---
# stimming-9h2q
title: 'Shared waterscape: crest lean after Buoy Business'
status: completed
type: feature
priority: normal
created_at: 2026-12-14T03:10:25Z
updated_at: 2026-12-14T03:11:11Z
---

Tom, 2026-12-14: '4 would like to try'.

## Summary of Changes

ocean-recipe.ts: leanScale(), Buoy Business's steepness law; seaState() gives lean, half the scale, at most 1.2. It follows Weather and Wave height; there is no amount slider.
ocean-surface.ts: uLean. Rollers and the FFT wind sea move each point ahead by lean times its height, down the rollers' heading; legSway takes lean so legs and spray match.
waterscape.ts: set({ lean }) is a gain, 0 by default, so other toys do not change. The spray finds the leaned surface.
FX lab Ocean card: Crest lean Off/On row, On by default.

Tom, 2026-12-14: the pre-BB sea first. The card's Crest lean row now starts Off.
