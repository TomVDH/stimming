---
# stimming-7lzf
title: 'Mobile: usability audit of Bar v5 and the whole UI, then fixes'
status: in-progress
type: task
priority: normal
created_at: 2026-12-20T07:33:29Z
updated_at: 2026-12-20T08:04:09Z
parent: stimming-o6un
---

Tom, 2026-12-19: 'spin off a session to focus on mobile usability of the barv5 and the ui of this entire stimmings project'. Audit on phone (375 x 812, 812 x 375) and watch stages in the Browser pane; then fixes Tom accepts, one part at a time, in shared/. Not ours: stimming-dwck, stimming-1fwb, stimming-z75k, signal-row2.js, cursor.js.

- [x] Audit: gate, menu, toy bar, doors, trays, Settings, How to play, corner icons, chip, annex, foot (stills: docs/qa/mobile-audit/)
- [ ] Audit, not done: nudge line, zoom rail tap, group doors, keyboard focus, reduced motion, real touch
- [x] Findings and stills to Tom, one direction for the worst part
- [x] Tom's pick: 'Build it on Prism' (one-row phone bar with a menu door)
- [ ] Fixes built, checked at phone, watch and desktop
- [ ] npm run build and npm run check pass

## Findings, 2026-12-19 (Browser pane, mouse clicks, 375 x 812, 812 x 375, 205 x 251)

1. Phone bar: a toy with many controls wraps to three rows (Prism: 114 px). Controls are 38 px tall. The name rail labels the wrong control.
2. Watch stage: card, readout, bar and tray overlap. The last bar row is below the fold.
3. Phone trays: tabs are 30 px tall and wrap to three rows. The tile row scrolls sideways; the arrow covers the last tile.
4. Corner icons: 34 px, no gap. The chip stands 7 px from them.
5. Page foot: the maker's mark covers Reduced UI motion; some text is 7.5 px. Menu foot links are 16 px tall.
6. Intro: the title is cut at the top edge (Prism, Star Chart; portrait and landscape).
7. Keyboard words on touch: 'I for the article' on the card; 'click' in How to play.
8. Landscape Settings: the third column is cut (owner: stimming-dwck).
9. ?all head: three rows and a lone bar character.

Holds: gate, menu grid, portrait Settings, How to play, annex article, landscape bar, a two-control bar (Pop field).
Local note: the raw index.html has no viewport tag; the Pages build adds it. Check the menu locally with that tag added.

Proposed direction for 1: one 48 px row on a phone; controls that do not fit fold into one menu door; its list has one 48 px row per control; a row with a tray opens it in place.

## Fix 1, 2026-12-19: one-row phone bar (Tom: 'Build it on Prism')

- [x] fold() in shared/signal-doors.js; rules in the Bar v5 section of shared/signal.css; DESIGN.md Narrow stages line
- [x] Checked in the pane on Prism: 375 x 812 (Piece, Crown, More; four rows in the list), 205 x 251 (More only; the list scrolls), 812 x 375 and desktop (no fold, as before)
- [ ] Tom's verdict on the still
- [ ] Not done: corner icons at 44 px (they would meet the chip), tray tabs, watch overlap of card and readout, foot

## Fix 2, 2026-12-20: phone trays (Tom: 'Keep it, do the trays')

- [x] Group doors: one row, 44 px, scrolls sideways, the shown door at its centre (signal.css, signal-doors.js)
- [x] Touch: no page arrows; the ribbon's end fade is 28 px
- [x] Checked in the pane: Star Chart at 375 x 812; desktop keeps the wrapped 30 px row and its arrows
- [ ] Tom's verdict on the still

## Fix 3, 2026-12-28: the watch stage (Tom: 'Fix the watch')

- [x] stim.css: the stage's 280 px floor gives way on a shorter screen, so the bar is in view
- [x] signal.css: a watch tray is group doors and ribbon; chip and corner icons hide while it is open
- [x] catalog/card.css: the watch card is name, type, second name; nudge.css: the line gives way to the card
- [x] Checked in the pane on Star Chart at 205 x 251; phone and desktop measured, no change
- [ ] Not checked: Prism and other toys at watch size, Settings and How to play at watch size, a real watch
- [ ] Tom's verdict on the stills

## Fix 4, 2026-12-28: the page foot (Tom: 'Fix the foot')

- [x] pagechrome.css: under 560 px the shared foot stacks in three centred lines; the dial's foot is unchanged
- [x] Checked in the pane on Pop field at 375 x 812: no overlap, both controls 44 px tall
- [ ] Not done: the menu's own foot links (Lab, Clock, Credits) are still 16 px tall
- [ ] Tom's verdict on the still

## Fix 5, 2026-12-28: corner icons (Tom: 'More fixes first')

- [x] signal.css: on a phone stage the corner icons are 44 px; a watch keeps 34 px
- [x] signal.css: at rest the chip is 44 px wide on a narrow stage; it stays at the top centre
- [x] Checked in the pane on Prism at 375 x 812: chip 166 to 210, icons from 223, the chip's links open and the icons hide
- [ ] Not checked: with the Dev icon (four icons reach the chip), a real phone
- [ ] Tom's verdict on the still

## Fix 6, 2026-12-28: the intro title (Tom: 'No, fix it')

- [x] intro.css: in the eave layout the title stands whole under the top edge on a container under 700 px wide or 480 px tall
- [x] Checked in the pane: Prism at 375 x 812 (still), Star Chart at 812 x 375 (measured); desktop keeps the hang of 0.25 em
- [ ] Not checked: other intro layouts, a real phone
- [ ] Tom's verdict on the still
