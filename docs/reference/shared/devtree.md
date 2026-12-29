# `devtree.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The Dev sheet's tree (stimming-xynf; `docs/plans/dev-sheet-tree.md`).
- `devTree(rows)` sorts a toy's flat Dev rows into Scene, systems, modules, sections and More effects.
- `devFind(rows, text)` gives the rows a search shows: every word stands in the label, the module or the section. Case and accents do not count.
- Each module ends with a Reset for its own rows; a system has one for its drivers' rows. It asks twice, sets the rows back at once and clears their stored values. The page does not reload.
- Plain data.
- `signal.ts` draws the tree for a toy that sets `devTree: true` in its spec. Albedo is the trial toy; no other toy sets it.
- A row's `start` is its value with no stored Dev row. The tree marks a row that left it, and a tap on the label sets it back.
