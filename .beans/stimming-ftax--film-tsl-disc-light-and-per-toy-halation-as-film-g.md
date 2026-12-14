---
# stimming-ftax
title: 'Film (TSL): disc light and per-toy halation, as film-gl.ts'
status: completed
type: task
created_at: 2026-12-14T08:58:38Z
updated_at: 2026-12-14T08:58:38Z
---

Tom, 2026-12-14: 'Yes split them up -- keep it efficient' (three shared TSL modules, one bean each).

film-tsl.ts gains what film-gl.ts has: setLight with r, fall, halOut (a disc source), and setHalation(tint, knee). Star Chart's TSL path calls them.

- [x] film-tsl.ts: disc light and halation setters
- [x] Star Chart TSL calls them
- [x] tests/film-tsl.test.mjs; shared/AGENTS.md row

## Summary of Changes

film-tsl.ts: setLight takes r, fall and halOut; setHalation sets the tint and the show pass's knee. Star Chart's TSL path passes its star's disc and colour. A test covers both.
