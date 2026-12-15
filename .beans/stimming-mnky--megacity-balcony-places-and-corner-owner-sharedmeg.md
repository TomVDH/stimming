---
# stimming-mnky
title: 'Megacity: balcony places and corner owner (shared/megacity/vancouver.js)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-15T07:46:11Z
updated_at: 2026-12-15T07:48:07Z
parent: stimming-msj1
---

Change in shared/megacity/vancouver.js, Tom's yes 2026-12-14. Other toys use this module: their balconies change too.

- [x] Fixed places: each prop has a reach and depth bands (glass, middle, rail, air); two props share floor only in different bands; one item per place
- [x] One face owns a wrapped corner: the face that starts there cedes its first 1.8 m (props and figures)
- [x] Tests pass (vancouver 14, sonder and rooms 29); pane shows balconies render with no errors
