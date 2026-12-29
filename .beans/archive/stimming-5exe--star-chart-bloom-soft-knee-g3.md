---
# stimming-5exe
title: 'Star Chart: bloom soft knee (G3)'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T20:05:15Z
updated_at: 2026-12-14T20:09:44Z
parent: stimming-e35i
---


Item G3 of stimming-sl8z. The bloom threshold is a hard knee at 0.9, so bright granules pop in and out of the glow. Use the knee option of bloomChain (898ca8c3), match the threshold so the total glow stays near G1, add a Bloom knee Dev row. Tom judges it live before the commit.

## Checklist

- [x] Knee and matched threshold in render.js
- [x] Bloom knee Dev row in main.js
- [x] Look at the Sun (long lens, full view) and Betelgeuse
- [x] Tom's yes live
- [x] Doc row list updated, commit

## Summary of Changes

- render.js: bloom.render takes knee (default 0.5). The threshold is 0.9 x (1 + 0.12 x knee), so the total glow holds.
- Measured (display luminance from bloom, knee 0.5 against 0): Sun long lens 0.99, Sun full view 0.96, Betelgeuse close 1.7 (its light sits under the threshold).
- main.js: Bloom knee Dev row next to Bloom falloff, 0 to 1; 0 is the old hard edge.
- docs/toys/starchart.md: the Post row list names Bloom knee.
- Tom signed it off live, 2026-12-06. Code commit b0755900.
