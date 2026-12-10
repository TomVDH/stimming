---
# stimming-ilmi
title: 'Menu: dead icon drawers of cut toys stop the icon script'
status: completed
type: bug
priority: critical
created_at: 2026-11-30T02:22:15Z
updated_at: 2026-11-30T02:22:15Z
---

The Lab cut (48189bd4, stimming-kiv1) removed 12 tiles. Five icon drawers in index.html stay: calmjar, breakers, aurora, lavaskin, hotice.
Each calls $('<id>').querySelector on a null tile and throws. The throw stops the one icon IIFE, so about 164 later icons do not draw. The dial shows blank Domino Day, Pendulum wave and Lichtenberg burn.

- [x] Remove the five dead drawer blocks from index.html
- [x] No console error on the menu; all dial icons draw
- [x] Commit and push
