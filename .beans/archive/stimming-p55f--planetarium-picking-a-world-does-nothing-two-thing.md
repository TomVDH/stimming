---
# stimming-p55f
title: 'Planetarium: picking a world does nothing, two things named save in bar.ts'
status: completed
type: bug
priority: high
tags:
    - toy:planetarium
created_at: 2026-12-07T10:14:35Z
updated_at: 2026-12-14T20:06:24Z
parent: stimming-aenj
---


Tom, 2026-12-07: 'Fix it now'. Since f9abf3ff, bar.ts declares a local save that hides the one from setup.ts. pickWorld calls the wrong one and throws, so no world change happens. Seen in the pane on main.

- [x] Rename the local one
- [x] World pick works in the pane, type check clean
- [x] Commit

## Summary of Changes

The local save in bar.ts is now keepStore. A world pick changes and stores the world again.
