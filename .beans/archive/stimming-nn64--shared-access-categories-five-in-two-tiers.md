---
# stimming-nn64
title: 'Shared: access categories, five in two tiers'
status: completed
type: task
priority: normal
created_at: 2026-12-07T04:15:53Z
updated_at: 2026-12-07T04:29:01Z
parent: stimming-0cau
---

Tom, 2026-12-06: "Five, two tiers"; "Drop them" (the 9 unused flag words).

Warn tier, opens the gate: Light (flash strobe), Motion (motion strong).
Note tier, shown only: Hands (motor hold, drag, keys), Colour (colour needed), Sound (sound needed).

- [x] shared/access.js: CATEGORY table; flags(), flagsHTML(), shouldGate(), gateItems() by category
- [x] Drop the unused words and glyphs: patterns, contrast, timed, sound risks, fast taps, two fingers, tilt
- [x] accesslab: access-data.js and the Feedback access editor follow
- [x] tests/access-calm.test.mjs follows
- [x] docs/plans/access.md: the categories
- [x] Pane check on Railgun intro, menu, bench; Tom yes; commit

## Summary of Changes

- `CATEGORY` in `shared/access.js`: Light, Motion (warn, gate); Hands, Colour, Sound (note). `flags()`, `flagsHTML()`, `shouldGate()`, `gateItems()` work by category; `HANDS` gives the gate line per need.
- Gone: the words, glyphs and record fields for patterns, contrast, timed, sound risks, fast taps, two fingers, tilt. `motor` takes `hold`, `drag`, `keys`.
- Bench: `access-data.js` reads the shell table; the Feedback editor and `inventory-model.js` follow. Tests follow.
- Docs: `docs/plans/access.md` section 0, `docs/inventory/schema.md`.
- Pane check: Railgun reads Light, Motion, Hands on the desk and in the intro row. Tom: "Yes, commit".

Icons: Tom, 2026-12-06: "go with our old style". The categories keep the hairline glyphs: Light flash, Motion motion, Hands hold, Colour colour, Sound sound. The access kit lists the five; its taps and drag glyphs go.
