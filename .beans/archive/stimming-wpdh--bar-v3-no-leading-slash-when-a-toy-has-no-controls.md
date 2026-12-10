---
# stimming-wpdh
title: 'Bar v3: no leading slash when a toy has no controls'
status: completed
type: bug
created_at: 2026-12-01T03:30:19Z
updated_at: 2026-12-01T03:30:19Z
---

Tom, 2026-11-30: a toy with no controls showed // before the main controls. A play group with only hidden parts still counted.

- [x] A group with no shown part is gone; a slash needs a shown group before it
- [x] Checked Car wash (no //) and Balloons (// and / kept)

## Summary of Changes

shared/signal.css: groups with only hidden parts take display none, and the slash rules count only shown groups.
