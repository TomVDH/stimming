---
# stimming-yhj2
title: 'Star Chart: each star sizes its prominences after its gravity'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T23:40:19Z
updated_at: 2026-12-14T20:11:37Z
parent: stimming-e35i
---


Item 5 of the star weather list in stimming-sl8z, part 3. A promSz row per star scales prominence size and eruption pace: giants large and slow, red dwarfs small and fast.

- [x] promSz row per star in sun.js, default [1, 1]; main.js sizes the prominences on each star switch and paces their eruptions
- [x] Doc line in docs/toys/starchart.md
- [x] Tom judges it live

## Summary of Changes

A promSz row per star (default [1, 1]) sets prominence size and eruption pace: cool giants 1.6 and 0.6, Arcturus 1.4 and 0.7, XX Tri 1.4 and 0.8, T Tauri 1.2, Procyon 1.2 and 0.9, Epsilon Eridani 0.8 and 1.2, Proxima 0.7 and 1.4. main.js resizes the prominences at load and on each star switch, and paces stepProms. Tom: yes.
