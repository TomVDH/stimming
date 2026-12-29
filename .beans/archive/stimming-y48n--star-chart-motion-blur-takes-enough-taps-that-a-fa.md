---
# stimming-y48n
title: 'Star Chart: motion blur takes enough taps that a fast zoom shows no copies'
status: completed
type: bug
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T20:29:57Z
updated_at: 2026-12-14T20:13:04Z
parent: stimming-e35i
---


Cinematic motion blur took 8 fixed taps. A fast zoom spread them far apart, so a bright core showed as a row of copies.

Fix: one tap for every 4 px of the move (2 to 24), offset per pixel by interleaved gradient noise. A still frame takes one tap. Only the POST shader in starchart/render.js.

- [x] Taps scale with the move, offset per pixel
- [x] Doc Frames line
- [x] Tom judges it live in Cinematic mode (Tom, 2026-12-06: yes, commit it)
- [x] Commit

## Summary of Changes

The POST shader takes one blur tap for every 4 px of the move, 2 to 24, offset per pixel by interleaved gradient noise. A still frame takes one tap.
