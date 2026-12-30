---
# stimming-gzm3
title: 'Beer and Fruit: tray pictures preload when idle'
status: completed
type: task
tags:
    - toy:beer
    - toy:fruit
created_at: 2026-12-01T05:57:51Z
updated_at: 2026-12-01T05:57:51Z
---

Tom, 2026-11-30: the tray's 3D alpha pictures should show on load.

- [x] Fruit (15, 1.0 MB) and Beer (5, 132 KB) fetch once the page has loaded and is idle
- [x] Save-data browsers keep the lazy fetch
- [x] Checked: all fetched with the tray closed, no errors

## Summary of Changes

fruit/tray.js and beer/tray.js preload().
