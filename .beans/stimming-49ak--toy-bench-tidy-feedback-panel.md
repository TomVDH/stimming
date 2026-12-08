---
# stimming-49ak
title: 'Toy bench: tidy Feedback panel'
status: todo
type: task
priority: normal
created_at: 2026-11-28T20:46:39Z
updated_at: 2026-12-06T07:24:54Z
parent: stimming-0cau
---

Make a restrained visual cleanup of the toy desk Feedback panel.

- [x] Align Feedback buttons with the desk Signal treatment
- [x] Tidy spacing and responsive form grids
- [x] Preserve preview, form, overview and persistence behavior
- [x] Run available code and design checks
- [ ] Check the complete workflow in the in-app browser at 1280 px, 375 × 812 and 812 × 375

## QA

- Build, JavaScript syntax and diff checks pass.
- Full type checking remains blocked by existing errors at `shared/flare.js:188`.
- The detector reports only the existing 14 px tile-radius advisory.
- Browser workflow and responsive review remain.

## Pane check (2026-12-05, band 4)

Pop field, Feedback tab, on Tom's server. Layout and reading only; no save, export or delete pressed. No localStorage key changed.

- 1280 x 800: no overflow. One fault: the Technical stack heading starts 2 px right of the other section headings (56 px against 54 px).
- 375 x 812: the tab row clips YAML at the right edge (nav scrolls, 33 px hidden, no cue). The toolbar wraps to four rows with stray / and // separators at the row ends. The sticky header is three rows. The verdict form stacks cleanly.
- 812 x 375: no overflow. The sticky header is 81 px of 375. The stage is taller than the window; Play sits at the fold.
- Not checked: save, persistence, overview, delete.

Parked 2026-12-06, docs/plans/equalize.md
