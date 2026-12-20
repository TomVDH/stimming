---
# stimming-86x2
title: 'Signal tray: a clear glass option, for a tray that changes the picture'
status: completed
type: task
created_at: 2026-12-20T22:36:56Z
updated_at: 2026-12-20T22:36:56Z
---

Tom, 2026-12-20: 'Yes, fix the blur'. makeTray takes clear: true; its glass then only dims (brightness 0.7) and does not blur. Star Chart's Optics tray uses it, so the optic shows sharp while it is picked. Files: shared/signal-tray.ts, signal-tray.css, signal.ts, stim.ts (the spec type), docs/plans/bar-v3.md.

## Summary of Changes

The option, its CSS rule, the spec type and the Bar v3 Glass row. No other tray changes.
