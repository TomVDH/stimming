---
# stimming-z3ur
title: 'Design: refresh .impeccable/design.json to Signal Stim'
status: completed
type: task
priority: normal
created_at: 2026-12-05T20:40:17Z
updated_at: 2026-12-06T04:45:00Z
parent: stimming-wr49
---

The sidecar is a 2026-11-16 Bar v2 snapshot. Bring it in line with DESIGN.md: Signal Stim hover, control size, no boxes, 30 fps beats.

- [x] Replace obsolete motion items with Signal Stim beats
- [x] Replace Bar v2 components (chip, segments, slider, sheet, key strip, crumb, pill) with Signal Stim parts
- [x] Fix stale dos and don'ts; add the One Button Hover, One Control Size, No Box and Lab Voice rules
- [x] JSON parses; values match shared/signal.css

## Summary of Changes

Motion lists the Signal Stim beats: flash hover, edge-in fill, hover entry, bar presence, blur fade, sheet wipe, way-back wave, tray. Components are Button, Main control after //, Segments, Slider, Sheet, Tray and Way back; the Bar v2 chip, key strip, crumb and v1 pill are gone. New rules: One Button Hover, One Control Size, No Box, Lab Voice, 30 fps. Gabarito in the flash box and wave divider is now B612.
