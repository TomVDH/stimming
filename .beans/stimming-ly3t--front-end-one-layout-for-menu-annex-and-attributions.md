---
# stimming-ly3t
title: 'Front end: layout directions for the menu, the annex and Attributions'
status: in-progress
type: spike
priority: normal
created_at: 2026-12-29T10:30:00Z
updated_at: 2026-12-29T10:30:00Z
---

Tom, 2026-12-29: resume the menu layout, attribution layout and annex layout conversation.
Tom, 2026-12-28 (voice): the belt-fed menu is a separate session, "where we're gonna really deep dive on the front end of this entire project".

Found on main, 2026-12-29: the three pages hold three frames. The menu trial runs to the screen's edges, Attributions runs to the gutters, the annex stops at 1040 px in the centre. 150 of 155 annexes hold no words, so their page is empty.

A throwaway page, `feedlab/layouts.html`, shows two directions on real content. A phone has one layout for both. Still: `docs/qa/front-end-layouts-2026-12-29.jpg`. Nothing in `shared/`, `menu.html`, `credits/` or a toy changes.

- [x] A, picture right: a full-height picture at the right on all three pages, the name in a white box on it
- [x] B, picture on top: the same parts, with the picture across the whole width
- [x] Attributions: a source lights the toys that use it, from the page's own "Used in" rows
- [x] Annex: a page with words (Pop field) and one without (Pin art)
- [ ] Tom picks a direction, or one per page
- [ ] The feed from `stimming-bf7d` moves into the picked menu layout

The toy stills are 512 px squares. They fill A as they are; B crops them hard, so B needs a wide picture per toy.
