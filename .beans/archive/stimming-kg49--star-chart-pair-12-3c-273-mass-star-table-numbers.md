---
# stimming-kg49
title: 'Star Chart: pair 12, 3C 273 mass; star table numbers'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T06:48:41Z
updated_at: 2026-12-14T20:09:33Z
parent: stimming-e35i
---


Pair 12 of the two-by-two fix order in stimming-4vft (Tom, 2026-12-06: 'Yes, pair 12').

Fix #23: 3C 273: the doc says 260 million suns and a 1,100 R☉ horizon; the card says 890 million and 3,800 R☉. The facts.js header cites GRAVITY 2018.
Fix #33: the doc's star table: Vega 12.5 h (card 16.3 h); Rigel 78.9 R☉ (card 74) and 160 d (card 100 d); Zeta Oph 8 R☉ (card 9.1).

- [x] 3C 273: 890 million in the doc, the facts.js header and the sun.js comment
- [x] Star table: the toy data and the doc match the cards
- [x] Tom checks
- [x] Commit through tools/commit.sh

## Summary of Changes

- 3C 273: the doc, the facts.js header and the sun.js comment say about 890 million suns. The toy keeps its 1,100-sun horizon (from the older 260 million); the doc says so.
- sun.js: Vega day 0.52 to 0.68 (16.3 h); Rigel rsun 78.9 to 74, day 160 to 100; Zeta Oph rsun 8 to 9.1. The doc's star and clock tables follow (Vega 65 s, ×900, now after Regulus; Rigel 90 s, ×96,000).
- Tom, 2026-12-06: 'Good, commit pair 12'.
