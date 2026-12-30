# `panelloop-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Panel loop (stimming-w1n5): `panelLoop(GPU, TSL, renderer)`, once after `RectAreaLightNode.setLTC()` and before the first compile.
- three.js writes the code of each area light into each lit shader. Here two or more share one loop. The picture stays the same.
- Dépanneur has eight: its large shaders take 25 s in Microsoft's compiler, not 48 s.
- The count is a uniform, because Windows writes out a loop with a fixed count. The loop also ends at the number of lights, whatever the uniform says.
- `tests/panelloop.test.mjs`. Dépanneur is the reference.
