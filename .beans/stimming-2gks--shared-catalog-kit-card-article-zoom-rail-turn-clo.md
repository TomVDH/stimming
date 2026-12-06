---
# stimming-2gks
title: 'Shared catalog kit: card, article, zoom rail, turn clock'
status: todo
type: feature
created_at: 2026-12-06T21:53:50Z
updated_at: 2026-12-06T21:53:50Z
parent: stimming-f492
blocked_by:
    - stimming-gp9l
---

Hard rule 3: a change in `shared/`. Tom said yes on 2026-12-06 (`stimming-l34l`).
Strict TypeScript in `shared/catalog/`, ported from `starchart/card.js`, `article.js`, `rail.js`, `clock.js` and their CSS. The logic stays the same.
Only the star values become options: the compare body, the unit symbols, a figure slot on the card, the card styles.
Planetarium is the reference toy. The kit lands with its first commit.

- [ ] The Star Chart sources are committed, and no session edits them
- [ ] `types.ts`: the `CatalogFact` record
- [ ] `card.ts` and `card.css`
- [ ] `article.ts` and `article.css`
- [ ] `rail.ts` and `rail.css`
- [ ] `clock.ts` and `clock.css`
- [ ] Entries in `menuEntries` in `tools/build.mjs`
- [ ] Rows in `shared/AGENTS.md` and `AGENTS.md`; `GLOSSARY.md` entry
- [ ] Build and check: 0 errors
