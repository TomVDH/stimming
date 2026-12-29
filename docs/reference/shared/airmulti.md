# `airmulti.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The light that reaches a point after two bounces or more, as a table by sun height and eye height, after Hillaire 2020.
- `MULTI_GLSL` holds clean air; `multiTable()` makes it for haze.
- `atmosphere.js` and `atmosphere-tsl.ts` read it.
- Test: `tests/airmulti.test.mjs`.
