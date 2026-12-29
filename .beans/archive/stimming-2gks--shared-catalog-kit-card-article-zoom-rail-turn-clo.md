---
# stimming-2gks
title: 'Shared catalog kit: card, article, zoom rail, turn clock'
status: completed
type: feature
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T21:53:50Z
updated_at: 2026-12-14T20:13:42Z
parent: stimming-f492
blocked_by:
    - stimming-gp9l
---


Hard rule 3: a change in `shared/`. Tom said yes on 2026-12-06 (`stimming-l34l`).
Strict TypeScript in `shared/catalog/`, ported from `starchart/card.js`, `article.js`, `rail.js`, `clock.js` and their CSS. The logic stays the same.
Only the star values become options: the compare body, the unit symbols, a figure slot on the card, the card styles.
Planetarium is the reference toy. The kit lands with its first commit.

- [x] The Star Chart sources are committed, and no session edits them
- [x] `types.ts`: the `CatalogFact` record
- [x] `card.ts` and `card.css`
- [x] `article.ts` and `article.css`
- [x] `rail.ts` and `rail.css`
- [x] `clock.ts` and `clock.css`
- [x] Entries in `menuEntries` in `tools/build.mjs`
- [x] Rows in `shared/AGENTS.md` and `AGENTS.md`; `GLOSSARY.md` entry
- [x] Build and check: 0 errors

## Summary of Changes

- `shared/catalog/`: card, article, rail, clock and format in strict TypeScript, with their CSS. The build writes each `.js` (git-ignored).
- Star values are options: the compare body and glyph, the figure slot (`{ node, label }`), the place style, the ink.
- Classes are `cat-*`; the accent is `--cat-acc`. Constellation CSS stays in Star Chart until it adopts the kit.
- Time words go past a million years: N million years, N billion years.
- Planetarium uses card, article and clock. Star Chart still runs its own copies.
- Tests: `tests/planetarium-card.test.mjs`. Tom approved the card, the compare mark and the orbit mark on 2026-12-06.
