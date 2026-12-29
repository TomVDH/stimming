---
# stimming-3zyd
title: 'Site: the Access switch reads Accessibility'
status: in-progress
type: task
priority: normal
created_at: 2026-12-15T02:08:59Z
updated_at: 2026-12-15T02:10:20Z
---

Tom, 2026-12-14: 'rename Access to accessibility on main footer etc'. Label only: the footer switch (shared/menu/dial.ts, shared/pagefoot.js, shared/motion.js and its aria-label and title), the Settings row (shared/signal.ts), the credits page heading and its index link (credits/index.html). Code names (setAccess, data-access, #access) stay. Not changed: the desk's access.html workbench heading.

Done, uncommitted. Checked in the pane on Balloon letters: the footer switch reads 'Accessibility 1/0', aria-label Accessibility. Build and shared type check pass. Not looked at: the Settings row and the credits page in the pane. shared/menu/dial.ts and shared/pagefoot.js hold another chat's edits: commit by hunks.
