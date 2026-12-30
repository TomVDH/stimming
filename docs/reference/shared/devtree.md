# `devtree.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The Dev sheet's tree (stimming-xynf; `docs/plans/dev-sheet-tree.md`).
- `devTree(rows)` sorts a toy's flat Dev rows into Scene, systems, modules, sections and More effects.
- `devFind(rows, text)` gives the rows a search shows: every word stands in the label, the module or the section. Case and accents do not count.
- Each module ends with a Reset for its own rows; a system has one for its drivers' rows. It asks twice, sets the rows back at once and clears their stored values. The page does not reload.
- Plain data.
- `signal.ts` draws the tree in every toy's Dev sheet. A toy sets nothing.
- A toy names a group once, on its first row. A toy's own row with no group joins the toy's group above it. A row above every group stays loose, at the top.
- Own groups only: no Scene line. One module in no system: no More effects line. One line in the whole sheet: a plain name over its rows.
- A row's `start` is its value with no stored Dev row. The tree marks a row that left it, and a tap on the label sets it back.
- `fxRows()` gives `start`: the toy's `start` option, then what `fxValues()` kept, then the value the toy passes. A value that `fxStored()` read is no start: pass `start` with it.
- A toy that drives a row (a clock, a shot) gives `start` as a function, so the row does not read as changed. Example: the Hour row in `depanneur/src/ui/bar.ts`.
