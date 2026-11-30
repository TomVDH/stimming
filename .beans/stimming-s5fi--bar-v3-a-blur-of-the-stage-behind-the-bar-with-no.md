---
# stimming-s5fi
title: 'Bar v3: a blur of the stage behind the bar, with no darkening'
status: completed
type: task
priority: normal
created_at: 2026-11-30T10:34:18Z
updated_at: 2026-11-30T10:41:17Z
---

Tom, 2026-11-30: "have bar v3 have a blur background", "no darkening though", "not a shader -- css blur -- like we do already".

- [x] shared/signal.css: backdrop-filter blur(14px) on .sg-bar, as the Dev popover already has; no fill
- [x] Check that the flash box still inverts only the bar's own words
- [x] docs/plans/bar-v3.md and DESIGN.md

## Summary of Changes
One rule on .sg-bar. Checked on Kaleidoscope over a bright test pattern laid behind the bar: the pattern is blurred under the bar's box and not darkened; a pointer on a control still gives the clean white flash box. The test pattern and test style were removed after the check.
Not checked: the cost on a heavy toy (a backdrop blur over a live canvas is paid each frame while the bar shows; the bar hides after 8 s), a wrapped two-row bar, and Safari.

2026-11-30: Tom: "take off drop shadow from bar v3 icons". The drop shadows on the bar's keycaps, icons and caret are gone; the words keep their dark edge. Not looked at in the pane after the change.
