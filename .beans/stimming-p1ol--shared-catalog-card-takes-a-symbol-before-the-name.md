---
# stimming-p1ol
title: 'Shared: catalog card takes a symbol before the name'
status: completed
type: task
priority: normal
created_at: 2026-12-07T06:46:53Z
updated_at: 2026-12-07T06:51:24Z
parent: stimming-f492
---

Tom, 2026-12-06: 'can we get the planetary symbols for the solar system planets'. He picked the card name line, drawn as SVG, with the Moon and Pluto too.

The kit's card gets an optional symbol option: a function from id to an element. The element stands before the name in every style and takes the name's colour. Star Chart passes none, so it does not change.

## Checklist
- [x] CardOptions.symbol in shared/catalog/card.ts, for intro, stamp and caption
- [x] .c-sym in shared/catalog/card.css
- [x] Kit doc line, if one lists the options (none lists them)
- [x] Star Chart's card unchanged: it passes no symbol

## Summary of Changes

CardOptions.symbol: a function from id to an element. named() puts it before the name in intro, stamp and caption, reduced motion too; the caption types the name after it. .c-sym in card.css: 0.86em, stroked in the name colour, the halo as drop shadows. npm run check: 59 projects, 0 errors.
