---
# stimming-apm3
title: 'Star Chart: a tap sets off the magnetar''s giant flare'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T22:37:05Z
updated_at: 2026-12-14T20:08:41Z
parent: stimming-e35i
---


Star weather item 4, third star type (Tom, 2026-12-06). SGR 1806-20's giant flare ran only on its own 45 s clock.

Fix: a tap on the magnetar sets the giant flare off at once (flash, torn fireball shell, pulsing tail), once the last flash has died (3 s), so taps never strobe. The 45 s clock runs on from the tap. main.js only (`flareAt`, `quakeAge()`).

- [x] Tap sets off the giant flare
- [x] Doc line
- [x] Tom judges it live on the magnetar (Tom, 2026-12-06: yes, commit it)
- [x] Commit

## Summary of Changes

`flareAt` sets `quakeFrom` so the giant flare starts at once, gated by `quakeAge() > 3`.
