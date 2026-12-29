---
# stimming-p71p
title: 'Nudge: no line while a bar menu is open'
status: in-progress
type: bug
priority: normal
created_at: 2026-12-15T00:14:52Z
updated_at: 2026-12-15T00:15:20Z
---

Tom, 2026-12-14: 'nudges cannot play when the bar menus are open'. shared/nudge.ts: show() waits while a tray or sheet is open (Dev excepted: its Show rows play a nudge on purpose), and tries again after.

Done in shared/nudge.ts show(), uncommitted. Check on Prism: a test line asked for with a tray open did not show (0 lines after 1.5 s); it showed within 2.5 s of the tray closing. Build and shared type check pass. Applies to every bar style. Not checked: a real idle nudge, Settings and How to play (same selector), a line already on screen when a menu opens by keyboard.
