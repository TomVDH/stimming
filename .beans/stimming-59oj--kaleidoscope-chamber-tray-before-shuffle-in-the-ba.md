---
# stimming-59oj
title: 'Kaleidoscope: Chamber tray before Shuffle in the bar'
status: completed
type: task
priority: normal
tags:
    - toy:kaleido
created_at: 2026-12-14T09:32:34Z
updated_at: 2026-12-14T20:07:46Z
---

Bar order rule (Tom, 2026-12-14): menus, selectors and tray actions far left; Shuffle last, just left of the //. Standard: Order row in docs/plans/bar-v3.md.

- [x] Swap chamber before shuffle in kaleido/src/main.ts
- [x] Build and type check
- [x] Commit

## Summary of Changes

The Chamber tray action now comes before Shuffle in `bar.actions`. Shuffle ends the play group. The shell places the Turn slider in its own group before the `//`; that layout is shell-wide and stays.
