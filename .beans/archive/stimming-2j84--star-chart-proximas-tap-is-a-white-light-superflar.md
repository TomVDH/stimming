---
# stimming-2j84
title: 'Star Chart: Proxima''s tap is a white-light superflare'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T22:27:20Z
updated_at: 2026-12-14T20:11:19Z
parent: stimming-e35i
---


Star weather item 4, first star type (Tom, 2026-12-06). Proxima is the only red dwarf flare star; its 2016 superflare made it about 68 times brighter in seconds.

Fix: a star with `superflare` (Proxima, 1.6) answers a tap with a white-light flash of about 9,000 K: blue-white, it floods the disk round the site, lights the whole face and glows past the limb while the site faces the eye. It rises in 0.25 s, falls fast, then leaves a long faint tail, gone by 40 s. Drawn in FINAL (`superflare()`); launched in main.js with the flare and CME. Calm dims it to 0.6.

- [x] superflare in sun.js, main.js and FINAL
- [x] Doc line
- [x] Tom judges it live on Proxima (Tom, 2026-12-06: yes, commit it)
- [x] Commit

## Summary of Changes

Proxima carries `superflare: 1.6`. A tap there sets `uSuper`; FINAL's `superflare()` floods the disk round the site with blue-white light and glows past the limb, gone by 40 s.
