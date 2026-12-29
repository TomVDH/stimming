# `catalog/`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The catalog kit for the space band: `card.ts` (the card), `article.ts` (the article), `marks.ts` (the size chart and the constellation drawer), `rail.ts` (the zoom rail) and `clock.ts` (the turn clock), `switch.ts` (the object switch: a fade to black, the swap at black, the light back; Tom, 2026-12-27; Deep Field is its first user), each a live nudge line from `nudgeLive` in `nudge.ts`, `veil.ts` (the optional dim and blur under the card and the article, off unless the toy's `shade` option says on), `format.ts` (ratios and time in words), `types.ts` (the `CatalogFact` record).
- The card and the article are Star Chart's finished ones (Tom, 2026-12-06; bean `stimming-0gb2`); Star Chart is their reference, through `starchart/src/info.ts`.
- Planetarium uses them too (Tom, 2026-12-06); it is the reference for the rail and the clock.
- Deep Field uses them too (Tom, 2026-12-07): the compare glyph is text (☉, ⊕) or a drawn mark (its Milky Way spiral).
- Each module loads its own CSS.
- Strict TypeScript; the build writes each `.js`.
