---
# stimming-p3bf
title: 'Prism: Spectroscope is a mode; + Piece palette'
status: completed
type: bug
priority: normal
tags:
    - toy:prism
created_at: 2026-11-09T23:22:41Z
updated_at: 2026-12-14T20:12:21Z
parent: stimming-ubwe
---


Tom (2026-11-09): the Spectroscope is a mode, not an added object; the tray looked bad and its '+ Prism' label said nothing.

- [x] Top-left choice is now Mode: Table | Spectroscope (stepper on phones).
- [x] Pieces come from a '+ Piece' button (key A) that opens a palette of labelled tiles: tap to drop into the light, drag to place.
- [x] The '‹ Table' chip in the Spectroscope is gone; the mode switch and Esc return.
- [x] + Piece and Clear grey out in the Spectroscope.
- [x] A short stage lays the palette out in one row.
- [x] Checks: 1280, 375 x 812, 812 x 375; palette tap, drag and key A. tests/bar-v2.html: 97 pass, 1 fail from the shell (logo halo, 98b29d3), not Prism.
