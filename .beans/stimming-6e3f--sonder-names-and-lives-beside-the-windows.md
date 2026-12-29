---
# stimming-6e3f
title: 'Sonder: names and lives beside the windows'
status: in-progress
type: task
tags:
    - toy:sonder
created_at: 2026-12-17T23:28:05Z
updated_at: 2026-12-17T23:28:05Z
parent: stimming-msj1
---

Tom, 2026-12-17: "when we look at an apartment or at the building, we can hit a button and little names and snippets for people's lives will display."

This is newer than the note in stimming-6jzj that its stories are never labelled. The layer is off by default, so both hold.

- [x] One bar action and the L key turn the layer on and off; off by default
- [x] Building view: a few labels beside lit windows, never overlapping, following their windows
- [x] Apartment view: the people of the home in the middle, with more about each
- [x] A home keeps its people and its story from every side (test)
- [x] The line fits the room: its use, lit or dark, who stands in it
- [x] Reduced motion, keyboard and screen reader
- [ ] Tom agrees the tone and the look, on a dozen stories
- [x] The rest of the stories
- [x] docs/toys/sonder.md

Files: sonder/lives.js, sonder/lives-text.js, hooks in sonder/main.js and sonder/index.html.

Tom, 2026-12-17, on the first version: "good early concept -- we'd want more displayed and aligned differently dependign on zoom levels always".

Done after that: three alignments that switch with the zoom, more labels, and all the stories.
Checked in the pane: the three zooms, a phone size, the site's reduced motion switch, opening a label by a click and back. Not checked: a real screen reader; frame times on a visible page.
A home is one room (the owner column). Two rooms of one flat have different people until `planRooms` in shared/megacity/vancouver.js gives each room its flat; that is a shared edit and needs Tom's yes.

After the first commit: labels no longer cast rays at the whole city (14 ms each); the longest step went from 67 to 19 ms.

On the main tower (bc1b7af26): a room's front is every lone face on its side, so one label spans the whole room. Checked in the Browser pane with the model, all four sides far and near, two sides close; the longest step was 13 ms.

- [x] One household per flat (stimming-y5mx)

Tom, 2026-12-17: "too many show up at once", "your dummy texts are pretty bad", "no more than 5 at the same time".

- [x] At most five homes show; the next five follow after 14 s
- [x] docs/toys/sonder-lives/: BRIEF.md and lives.csv, 2500 set combinations with empty text cells
- [ ] Another model fills lives.csv (batch 1 of 50 is in, from Gemini)
- [x] The filled table replaces lives-text.js: tools/sonder-lives.mjs checks a batch and writes it
