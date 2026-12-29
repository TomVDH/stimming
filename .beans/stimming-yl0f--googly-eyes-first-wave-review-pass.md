---
# stimming-yl0f
title: 'Googly eyes: first-wave review pass'
status: completed
type: feature
priority: normal
tags:
    - toy:eyes
created_at: 2026-12-13T22:57:31Z
updated_at: 2026-12-14T03:46:36Z
parent: stimming-e74b
---

Tom's answers (stimming-e74b, 2026-12-13). The first deal stays the classic look (S tier); Shuffle deals the variety.

- [x] Instance buffer and draw take up to 300 eyes; ticks stay capped
- [x] Shuffle: 3 to 300 eyes, so sizes run from tiny to plate-sized
- [x] Shapes: square, hex, octagon, star, heart, oval (backing outline; round dome inside)
- [x] Colours: 12 iris colours on Shuffle
- [x] Rare cat (slit) and goat (bar) pupils, any deal
- [x] Doc: docs/toys/eyes.md

## Summary of Changes

The first deal keeps the classic look (round, black pupils, 22 to 34 eyes); only rare cat (2.5%) and goat (1.5%) pupils can show there. Shuffle deals 3 to 300 eyes (log-uniform), so eyes run tiny to plate-sized. Shapes on the backing: square, hex, octagon, star, heart, oval, as one shape per deal or a mix; the dome stays round. Half the shuffled deals give every eye one of 12 irises. Instance stride 28, cap 300.

## Shaped collisions (Tom, 2026-12-13)

Tom asked that shaped eyes collide by their shape. separate() now uses each shape's edge radius along the centre line (a 64-ray table from a TypeScript copy of the shader SDFs), so hexes, hearts and stars nest edge to edge.

## Final slate

Tom, 2026-12-13: locked. Only controls, copy or annex work. Sealed once the annex is furnished.
