# `system-picture.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The Picture chain (stimming-dk6c): `makePicture({ day, weather, from, camera, lensGain, exposure })`.
- `PICTURE.order` is the order of the passes.
- It puts the key light on the lens lights (`lenslights.ts`, light `key`), gives the toy's exposure in stops to the grade, and sets `filming`: the grain of `filmGrade()` goes to 0 while Film draws.
- No renderer, no effect import.
- Test: `tests/system-picture.test.mjs`.
