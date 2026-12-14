---
# stimming-07mn
title: 'FX lab Ocean card: artefacts and seams before Play'
status: completed
type: bug
created_at: 2026-12-14T04:34:21Z
updated_at: 2026-12-14T04:34:21Z
---

Tom, 2026-12-14: 'upon start we get this weird artefact and seaming in the sea deck -- it goes away once we start playing'.

## Summary of Changes

Cause: the card's still frame (draw) rendered without sea.step, so the FFT maps and foam memory were never filled until Play. draw() now calls sea.step(0, camera): the FFT runs at the current time and no time passes. Sea version v13.
