---
# stimming-hc7k
title: 'Controls: help coverage check and the missing help rows'
status: in-progress
type: task
priority: normal
created_at: 2026-12-05T20:50:00Z
updated_at: 2026-12-05T21:10:00Z
parent: stimming-a5rs
---

Tom, 2026-12-05: "start 7 and 1". The controls audit (https://claude.ai/artifact/79W3ZNi7UPdVS4Ums2Ce44) lists work that needs no ruling: a help coverage report, and the help rows that are missing.

`tools/helpcheck.mjs` reads each toy's `bar` spec. It reports an action key or a choice key that How to play does not list, a help word that is not a pointer word or a key, and a `tap` or `swipe` row, which the shell hides on a desktop. It only reports; `--strict` exits 1.

- [x] `tools/helpcheck.mjs`, report mode
- [x] Missing key rows: sonar, wires, fruit, doubleslit, forge, icebreach, milkcrown, stirbar, moire, contour, broodsnijder, rosewindow, wafer
- [x] Packed rows split, one key to a row: fruit, doubleslit, forge, icebreach, contour, broodsnijder
- [x] Stray help words: wires `hold N`, fruit `swipe` and `flick`, broodsnijder `tap` and `pull`, icebreach `tap`, rainstick `Beads` (a Settings row, not an input)
- [ ] Tom reads the new rows in How to play
- [ ] Still reported, needs copy: no help rows on washer, ladder, windtunnel, schlieren, lichtenberg, steelwool, calaeno, salmonrun, flarestack; balloons `tap` is a touch-only row on purpose
