---
# stimming-tcwq
title: 'Sonder: contact sheet of every item in and on the homes'
status: completed
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-17T10:07:50Z
updated_at: 2026-12-17T10:18:43Z
parent: stimming-msj1
---

Tom, 2026-12-17: 'Do we have a contact sheet for all possible furntirure and geoometry', then 'Build the sheet'. A page at sonder/sheet.html draws each item with Sonder's own code; Tom marks keep, redo or cut. No edit in shared/.

- [x] Every indoor set, flat card, fixture, wall, small thing, figure and balcony piece has a cell
- [x] Each cell turns or swings; a drag turns it by hand
- [x] Keep, redo, cut and a note per item; copy the marks as text
- [x] The page stops with a clear error when the shader it patches changes; a test guards it
- [x] Checked in the browser pane

## Summary of Changes
- sonder/sheet.html, sheet.js, sheet-items.js, sheet-patch.js: eleven groups, drawn by the room shader and balconyDecor, patched in the page. Nothing in shared/ changed.
- Marks stay in the browser (localStorage); Copy marks gives one line per item.
- Found: sets 2, 8 and 9 are one model; so are 24 and 25. No room asks for set 66. The dog figure is broken.
- Names of sets 0 to 31 are read from their shapes; the code never named them.
- Not on the sheet: curtains, blinds and breath on the glass.
