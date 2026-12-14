---
# stimming-fkss
title: 'Signal bar: no edge pixel from the resting flash box'
status: completed
type: bug
created_at: 2026-12-14T09:06:36Z
updated_at: 2026-12-14T09:06:36Z
---

Tom, 2026-12-14: the vertical lines at the bar's ends and beside Sound. The flash box's white sides kept a 1 px sliver at rest. They now rest just past the edges.

## Summary of Changes

shared/signal.css: the split gradient's white sides use split * 1.02, so at rest they sit past both edges. Checked on Prism at 1440 x 900.
