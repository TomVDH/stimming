---
# stimming-z0il
title: 'Annex: ready the flash-cut transition and the content kit'
status: todo
type: task
priority: normal
created_at: 2026-11-29T04:50:38Z
updated_at: 2026-12-06T07:24:54Z
parent: stimming-0cau
---

Get the Annex ready in the toy desk's Annex tab (accesslab/panels/annex.js). Start from Tom's pick, H Flash cut.

- [ ] Transition: tune the flash cut, one visual change at a time, each shown to Tom live
- [x] Content kit order: title block, the idea, making of, notes (three, then a button), credits table, also try
- [x] Heading rail left, reading column 66ch, rail on top under 900 px
- [x] Data from toys.json plus <id>/annex.json; pilot on trainride
- [ ] Title block: propose options to Tom (Window was trite)
- [x] Docs: docs/plans/annex.md drops stimming-465y and Recede; overview/index.html Toy annex line

## Progress (2026-11-28)

- annex.js reads <id>/annex.json: idea, how (Making of), notes (three, then Show all), credits (own rows, then libraries).
- Sections: heading rail, then a 66ch reading column.
- trainride/annex.json gets a draft idea paragraph.
- Checked live on Train Ride at full width and 768 px. Credits Part column wraps (34%).

Title-block options to propose: Say it, Keys, Stamp, Ident.

Transition change 1, cut line (white edge flash at mid travel): Tom dropped it (2026-11-28). Fix: the No-still label no longer shows over the live toy.

- 2026-11-29: the live toy leaves the layout (display: none) once the sheet covers it, so it stops drawing (Tom). Preview toy: Pop field.

- 2026-11-29: full-screen lab controls are a Signal bar at the top, on shared/signal.css; Tom: keep it.

- 2026-11-29: Tom: the lab must mix transition and title. Every title layout now works under every transition (Flash cut, Placard, Lead figure); the full-screen Signal bar picks both. Say it and Your frames are lab options, not yet judged. Idle hide for the bar: stopped, not built.

- 2026-11-29: M · Monogram transition (the Bar v3 monogram grows from the top left into the sheet): built, Tom: not it. Removed, not committed.

- 2026-11-29: the Annex control box loses its border (Tom, via the Toy bench session: 'Yes, send it'). Next, same yes: the Sheet prose, the 'to shoot' stubs.

- 2026-11-29: the Sheet view loses its prose; names and verdict tags stay.

- 2026-11-29: the 'to shoot' picture stubs are out of Making of; docs/plans/annex.md says so.

- 2026-11-29: S · Switch off transition (tube collapse to a line, a dot, the emblem); Tom: keep it. Monogram's fault was 'too plain'.

- 2026-11-29: W · Flash wave transition (tiles flash and cut to dark from the foot up; the emblem's tiles hold the ink); Tom: keep it.

- 2026-11-29: title 4 · Intro, again (flash box lands, emblem takes the ink and settles by the name); Tom: keep it. The full-screen lab bar hides after 2.5 s and returns at the top edge.

- 2026-11-29: title 5 · Cut-out (white block, emblem and name cut out, name fitted to the column); Tom: keep it.

2026-11-29: DESIGN.md now names Bar v3 as the standard in its main text: a Bar (Bar v3) component, the Lab Voice Rule, the Do line, three rulings rows. Tom: "Yes, write them".

2026-11-29: checked all 25 transition and title pairs at rest on a second small toy, Kaleidoscope (a gradient ink, a long name), at 1200 x 900. 24 pass. One fault: Lead figure with the Window title; the name is wider than its column and runs under the picture. Motion is still not checked.

2026-11-30: Tom picks the title Intro, again. The part index under the title (a link row between two hairlines) is removed: Tom, "trite". Next: five layouts of the annex page itself.

2026-11-30: a Page pick on the lab bar (the layout of the parts under the title). Page 1 · Reel is built: one part per screen, a frame number, a very large heading. Checked at rest on Pop field; the heading's landing beat is not checked. The lab's default title is now Intro, again. Four more pages follow, one per verdict: Plate, Broadside, Margin, Log.

2026-11-30: Tom keeps page 1 · Reel. Page 2 · Plate is built: the four facts as large slab caps values under the title, and each part as a small label with its matter on the same four-column grid. Checked at rest on Pop field with the title Intro, again; not checked narrow or on another toy.

2026-11-30: Tom on Plate: generic, not at the Awwwards bar, not personable. Plate is removed. Page 2 is now Lead lines: each part opens with its first sentence large, a small tag with the toy's emblem names it, every second part is offset. Checked at rest on Pop field (draft copy only); not checked on a toy with real annex copy.

2026-11-30: Tom on Lead lines: generic and not very personable; it is removed, and the page layouts stop (Rail and Reel stay). Tom: "let's just get a spot for the series with the title". Built: the series icon and name in slab caps under the toy's name, in all five titles. Checked at rest on Pop field; the beat is not checked.

2026-11-30: Tom: the series spot "goes below"; it is now the title's last line, under the motto. Pop field is the annex testing ground: pop/annex.json is a full dummy annex (test copy, not approved). Tom: the lab needs a real clean-up later, possibly outside this tool because of its context cost.

2026-11-30: Tom picks W · Flash wave as the transition for now; it is the lab's default and carries the star. The bare annex is built on the tab: a toy with no annex.json shows the title, the line "Musings are always around the corner somewhere...." and the footer. Checked at rest on Pin art; Pop field still shows its full dummy annex. Not done: the port to the real toy pages (shared/, own bean, Tom's yes).

2026-11-30: the shell port is bean stimming-1aqq.

- [ ] Content standard: written in docs/plans/annex.md (Tom: 'Yes, write it', 2026-11-30). Intro is the menu quip (Tom, 2026-11-30). Open: a loop block, notes kept or dropped. Next: the shell reads intro and body.

Parked 2026-12-06, docs/plans/equalize.md
