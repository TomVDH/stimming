---
# stimming-y0zs
title: 'Glass: glass type is a stepper at the left of the bar'
status: completed
type: task
priority: normal
tags:
    - toy:glass
created_at: 2026-11-03T21:18:07Z
updated_at: 2026-12-14T20:09:21Z
parent: stimming-x6ef
---


Tom wants the glass control more usable and left aligned.

- [x] Stepper at the far left: previous, name, next
- [x] The name opens a tray of all nine, left aligned
- [x] Settings goes; it held only the glasses
- [x] QA at 1280 and 375 px, clean console
- [x] Commit through a private index and push

## Summary of Changes

- The bar is the glass stepper, Hammer | Gun | Brick, Rewind, then the (i).
- The arrows step and wrap. The name opens a tray of all nine from the left edge. It opens on tap only, so hover does not cover the pane.
- Settings is gone. It held only the glasses.
- On phones: stepper, Rewind and (i) on one row, tools on the next.
- The bar now shows two choices. This departs from the one-group rule at the request of Tom.
