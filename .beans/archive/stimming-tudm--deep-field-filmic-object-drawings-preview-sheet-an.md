---
# stimming-tudm
title: 'Deep Field: filmic object drawings, preview sheet and trial'
status: completed
type: task
priority: normal
tags:
    - toy:deepfield
created_at: 2026-12-08T06:28:32Z
updated_at: 2026-12-14T20:06:05Z
---


Tom, 2026-12-07: "lets get the deep field icons on the way here", after Star Chart's drawings became its standard icons (stimming-dg4m). Round 3 of 3. Same look and the same edge rule: each drawing fades out before its box edge.

Files: deepfield/src/drawings.ts, deepfield/drawings-preview.html, deepfield/src/ui/bar.ts (the hook), docs/toys/deepfield.md. deepfield/icons-preview.html is an untracked earlier sheet from another agent; left untouched.

- [x] Galaxy kit: tilted log-spiral arms, dust lanes, knots, layered ellipticals
- [x] 9 objects
- [x] Preview sheet: hero, tile, 18px chip
- [x] In the tray and the bar as the standard icons (Tom, 2026-12-07: "let's put those in for now"); no trial flag
- [x] Tom reviews ("not the strongest, but OK")

## Summary of Changes

- deepfield/src/drawings.ts: 9 drawings from the star kit plus a galaxy kit (tilted log-spiral arms in three widths, dust lanes, knots, layered ellipticals, ring annuli).
- ui/bar.ts: the tray (one size, 0.6) and the bar show them; the line glyphs are the fallback.
- deepfield/drawings-preview.html: the noindex tuning sheet.
