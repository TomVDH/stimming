# `sunmoon.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Where the sun and the moon stand for a date and a place: directions, the moon's phase, lit share, distance and tilt, risings and settings.
- It imports nothing.
- `tests/sunmoon.test.mjs` checks it against almanac values.
- Tarp wrap is the test bed; Albedo uses it too.
