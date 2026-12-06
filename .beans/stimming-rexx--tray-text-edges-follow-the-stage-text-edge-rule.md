---
# stimming-rexx
title: 'Tray: text edges follow The Stage Text Edge Rule'
status: completed
type: task
priority: normal
created_at: 2026-12-06T20:44:03Z
updated_at: 2026-12-06T20:46:19Z
parent: stimming-wr49
---

Tom, 2026-12-06: "Yes, fix tray" after the Stage Text Edge Rule ("Split by role").

- [x] Iosevka strokes use --edge (page arrows 4 px)
- [x] B612 group names: halo, not a 2 px stroke
- [x] About text: --halo, not its own 0 1px 6px shadow
- [x] DESIGN.md: stroke width is --edge (3.5 px), not 0.25em (too heavy on large text)
- [x] Look at Star Chart's tray before commit

## Summary of Changes

shared/signal-tray.css: Iosevka names, heading and page arrows take the --edge stroke; B612 group names and the about line take the soft halo (--halo, with its value as fallback, since --halo sits on .stim-bar). DESIGN.md: one stroke width, --edge. Checked in Star Chart (tray names, arrows, group name), Sorting (about line) and the desk Sheets view at 1280 px.
