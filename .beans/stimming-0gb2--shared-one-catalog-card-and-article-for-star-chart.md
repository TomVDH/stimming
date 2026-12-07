---
# stimming-0gb2
title: 'Shared: one catalog card and article for Star Chart, Planetarium and Deep Field'
status: completed
type: feature
priority: normal
created_at: 2026-12-07T06:04:42Z
updated_at: 2026-12-07T07:04:01Z
parent: stimming-f492
---

Tom (2026-12-06): "dont forget that this info and article card is a shared module that will go to planetary and deep field".
Hard rule 3: a change in `shared/`. Tom's yes comes before any edit.
The kit in `shared/catalog/` takes Star Chart's finished card and article (225caa38, `stimming-oujn`).
Star Chart ports first with no visible change. Planetarium, then Deep Field, follow one at a time; Tom judges each.

- [x] Plan written; Tom says yes (2026-12-06: "ok")
- [x] Kit: the card and article from Star Chart, in strict TypeScript
- [x] Kit: the size chart and the constellation chart
- [x] Star Chart runs on the kit; DOM and computed styles match the old build
- [x] Docs: `shared/AGENTS.md`, `docs/toys/starchart.md`
- [x] Planetarium ports; Tom judges (2026-12-06: "Good, commit")
- [x] Deep Field adopts; Tom judges (2026-12-07: 'Good, commit'; bean stimming-oz6i)

## Plan

**Into `shared/catalog/`** (Star Chart's code and CSS, word for word, classes `cat-*`, accent `--cat-acc`):
- `card.ts`, `card.css`: figure on top, name, type with place, size chart, Latin name, readout stack, i hint; Intro, Stamp, Caption; row-by-row wipe; view places; phone and short-screen rules.
- `article.ts`, `article.css`: one scrolling column; figure, name flash, type, Latin name, fact table, Fun facts on slab numerals, About with dithered photos, Easter eggs (name in the ink), Other names in groups, Wikipedia last, close hint.
- `marks.ts`: `sizeMark` (the size chart) and the constellation drawer. The 31 figures (`sky.js`) stay in Star Chart until Deep Field needs them.

**Per toy**: facts and card rows, ink, compare body (☉, ⊕, Milky Way), the figure (constellation, orbit mark), the row the size chart replaces, extra rows (Star Chart's diameter and Sun width), article texts and photos.

**Planetarium holds still**: today's kit files park as `card-v1`, `article-v1`; Planetarium's two imports point at them. Its own port deletes them.

**Order**: 1. Star Chart on the kit; proof is the card and article DOM and computed styles, old against new, for four stars and three styles. 2. Planetarium; Tom judges. 3. Deep Field, its own bean once Tom names what its card shows.

## Star Chart port (2026-12-06)

- Proof: old and new side by side in one page, every element compared (tag, attributes, text, box, every computed style). 12 cards (Vega, the Sun, Sagittarius A*, Betelgeuse in three styles) and 8 articles match; the only difference is the stamp keyframe name.
- `starchart/info.js` gives the star values and keeps the toy calls; `card.js`, `article.js`, `marks.js` and their CSS are gone.
- The type trials in `accesslab/` follow the move.

## Planetarium port (2026-12-06)

- `planetarium/src/ui/info.ts` uses the kit card and article; the orbit mark is the figure on top, scaled to 72 and 88 px, its label as the aria-label.
- `card-v1` and `article-v1` are gone; `Compare.glyph` is text only.

## Card readouts (2026-12-06)

Tom: the card's readouts read as console type. They take the article's fact table style in `shared/catalog/card.css`: label Slab 400, first letter capital, label ink; value B612 700 at 1.12 em; the article's spacing. Tom: "Good, commit".

## Summary of Changes

The catalog kit (`shared/catalog/`) holds Star Chart's card and article in strict TypeScript. Star Chart, Planetarium and Deep Field use it. Deep Field adopted it in bean `stimming-oz6i` (2026-12-07).
