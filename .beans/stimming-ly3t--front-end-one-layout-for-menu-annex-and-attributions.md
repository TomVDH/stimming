---
# stimming-ly3t
title: 'Front end: layout directions for the menu, the annex and Attributions'
status: in-progress
type: spike
priority: normal
created_at: 2026-12-29T10:30:00Z
updated_at: 2026-12-29T11:14:00Z
---

Tom, 2026-12-29: resume the menu layout, attribution layout and annex layout conversation.
Tom, 2026-12-28 (voice): the belt-fed menu is a separate session, "where we're gonna really deep dive on the front end of this entire project".

Found on main, 2026-12-29: the three pages hold three frames. The menu trial runs to the screen's edges, Attributions runs to the gutters, the annex stops at 1040 px in the centre. 150 of 155 annexes hold no words, so their page is empty.

The first two directions, a picture at the right (A) and a picture on top (B), are gone. Tom, 2026-12-29: "kill A and B -- letès come up with at least 10 diretions -- have codex do 10 with the same parameters".
Tom, 2026-12-29: "i like C and some of the other iterations". C is direction 1 now, Dial at the edge.

`feedlab/layouts.html` is a throwaway page. It opens on a grid with a picture of each direction. Each direction shows the menu, a toy annex and Attributions, on real content. One module and one sheet per direction stand in `feedlab/layouts/`; the shared parts are in `kit.js` there. Nothing in `shared/`, `menu.html`, `credits/` or a toy changes.

Claude's: Dial at the edge, Every toy on one dial, Tuner, Belt, Spines, Wall, Table of toys, Flap board, Two rooms, Projector, Dial at the foot.
Codex's first two: Type Specimen, Signal Reel.

- [x] Eleven directions by Claude, on all three pages, at desktop and phone size
- [x] A grid with a picture of each
- [x] Attributions: a source shows the toys that use it, from the page's own "Used in" rows
- [x] Annex: a page with words (Pop field) and one without (Pin art)
- [ ] Ten more by Codex (`codex-01` to `codex-10`), checked the same way
- [ ] Tom picks a direction, or parts of several
- [ ] The feed from `stimming-bf7d` moves into the picked menu layout

The toy stills are 512 px squares, so they are soft at full screen. A picked direction with a large picture needs larger captures. Projector and the icon side of Two rooms do not.
