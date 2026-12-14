---
# stimming-etkg
title: 'Intro: access row layouts in the intro lab'
status: scrapped
type: task
created_at: 2026-11-25T05:21:06Z
updated_at: 2026-11-25T06:30:00Z
---

Tom (2026-11-24): rework the intro text layout so it carries a row of access smart icons (flashing, motor effort, colour reliance, sound). Flashes, logo point and timings stay. Lab only: introlab/access.html. No shared/ edits.

## Checklist
- [x] Lab page introlab/access.html with placeholder glyphs
- [x] Layout A: foot row
- [x] Layout B: column tail
- [x] Layout C: rail beside the logo
- [x] Check phone width, no flags, all flags, reduced motion, aria summary
- [ ] Tom sees the layouts; record his pick

Scrapped (Tom, 2026-11-24): "Yes, retire it". The Access lab player (`accesslab/?play=<id>`, bean `stimming-9ex4`) replaces this page. It uses the real glyphs and the List, Line and Rail layouts. `introlab/access.html` was never committed; it is in the Recycle Bin.

## Notes
- The row rides the audio notice: same element, same beat (sndLag), same unfurl. A toy without sound gains one line beat when it has a flag.
- No flags: one quiet "No warnings" token, or no row (lab switch).
- Intro root is aria-hidden on toy pages; the summary sentence lives outside it (`#acc-note`, role note).
- C rail collides with a long name under reduced motion (the engine drops the badge padding there).
- Engine race seen: the fonts-ready refit in `shared/intro.js` can run mid-pop and crush `--copy-k` to 0.4. Lab refits after the pop. Needs its own bean.
