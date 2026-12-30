# `fonts/`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- B612 (400, 700) for writing. Iosevka Charon (300, 400, 500, 700) for names and labels: `--slab`.
- Iosevka Term Slab (400, 500, 700, 800) is for fixed-width text only, and for Charon's missing arrows (`Iosevka Arrows`).
- `fonts/fonts.css` is the one canonical font sheet; `stim.css`, `intro.css`, `index.html`, and pages off the shell load it.
