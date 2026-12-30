# `devrows.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- It imports fronts and small maths only, so a toy's Dev sheet loads no shader: a front holds its own default values, and the effect file takes them from the front (stimming-kd2g).
- Dev rows for shared modules: one group per module (Glow, Grade, Output, Flare, Weather, Daytime, Clouds, Smoke, World precipitation, Sky, Water, Pane drops, Rooms behind glass), the same ids, labels and ranges in every toy.
- These rows are the module's roots.
- `DEV_WIRES` maps a toy's semantic controls onto the roots, one formula per root (Pane drops: Train Ride, Window seat; Glow: each main-shelf and Slate toy; Sky, World precipitation and Rushing fog: Dépanneur, which runs its links from this table).
- A call may leave a root free, with the reason.
- `moduleRows()` builds rows, `readRows()` reads restored values.
- `shaderbench/bench.js` reads both tables.
- Wires is the reference.
