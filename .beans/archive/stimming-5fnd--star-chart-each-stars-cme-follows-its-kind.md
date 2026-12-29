---
# stimming-5fnd
title: 'Star Chart: each star''s CME follows its kind'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T23:28:03Z
updated_at: 2026-12-14T20:09:42Z
parent: stimming-e35i
---


Item 5 of the star weather list in stimming-sl8z, part 1. A tap's CME follows the star's field and size: Sun-like and young stars keep the full CME; red dwarfs' strong fields hold most back (it stalls near 2 R and falls); giants throw slow, wide, faint ones; hot, dead and lensed stars and brown dwarfs throw none.

- [x] cme row per star in sun.js; launchCme reads it
- [x] A held CME climbs and sinks back; a CME's width is a uniform
- [x] Doc line in docs/toys/starchart.md
- [x] Tom judges it live

## Summary of Changes

A cme row per star in sun.js: speed, width, light and the chance the field holds it back. launchCme reads it; stars without one throw no CME. A held CME climbs to about 2 R in 2.5 s and sinks back, its light gone by 11 s. A new uCmeW uniform carries each CME's half angle. Tom: yes.
