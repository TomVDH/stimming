# `intro.js`, `intro.css`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The intro.
- Signal ships (`DEFAULT_VARIETY`); Punch, in Signal's look, plays one time in ten (`RARE`); `?intro=<variety>` forces one.
- It shows Best with sound (`access.js`); the access flags are parked there (`FLAGS_PARKED`; Tom, 2026-12-14).
- It shows tech tags in the bottom-left corner, and places the block with `placeBlock()`.
- It is also the preloader: the load line, and the load note above it (`loadNote`, fed by `buildSteps(n, notes)`).
