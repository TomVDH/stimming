---
# stimming-yp39
title: 'Accesslab: rebuild the kitchen sink as a judging bench'
status: completed
type: task
priority: normal
created_at: 2026-12-06T05:14:42Z
updated_at: 2026-12-07T06:56:31Z
parent: stimming-wr49
---

Tom, 2026-12-05: the kitchen sink (accesslab/signal.html) needs a large overhaul; it becomes a judging bench. Source: the impeccable critique of 2026-12-05 (19/40). One visual change per step; Tom looks between steps.

- [x] Fix the blank tag specimens: read toy.tag and toy.tagNl, as shared/intro.js does
- [x] Put the judging surfaces first: live bar, gates, beats; tokens last
- [x] Add a candidate slot beside the live bar and the approved gate; mark the approved look (?vs=<page>)
- [x] Load shared/signal.css and real sg- markup; drop the ks- copies of button and keycap
- [x] Export setAcc from shared/signal.ts and drop the page copy of the ink logic (Tom's yes, 2026-12-05)
- [x] Pin each hover state on with a class; size each stage to its bar; re-clone on resize
- [x] Phone: check thin vertical lines seen in the header at 375 px (not seen again at 375 on the real bar rows; shared/signal.css untouched)
- [x] Phone pass: the frame never scrolls on its own (idle views take no height, minis clip their bar, tiles fit, the brand hugs its mark, frame height rounds up)
- [x] Show the real annex: Pop field's own page in an iframe, scrolled to its annex (the hand-made sample looked wrong, Tom 2026-12-05)
- [x] Organize by part (Tom, 2026-12-06): 1 Parts section (hover minis, controls, keycaps; then segments, stepper, slider, settings rows, choice tiles: done); 2 Live; 3 Sheets; 4 Gates tightened; 5 Annex; 6 Type and ink
- [x] Live bar follows the toy: remount with teardown, one sheet at a time, ?toy=
- [x] Phone header: the desk's tab row centres the held tab, clear of the edge fade (the kitchen sink's own header is hidden in the desk); the toy line keeps one row and scrolls across with the same fade
- [x] Display sample and label to B612 700 (800 was a faked bold)
- [x] Visible --bg swatch (hairline, from the Type and ink merge)
- [x] Way back label: the Annex row names the Credits brand link; the way back is the stage-top diamond
- [x] Tom signs off the bench (Tom, 2026-12-06: "Signed off")

## Parked

Parked 2026-12-06, docs/plans/equalize.md. Done: steps 1 to 6 (tag line, order, ?vs slot, real sg- parts, setAcc export, pinned shapes, real annex embed). Step 7 paused before any edit; no uncommitted work. Next: gates and intro as real embeds, or step 7, at Tom's pick.

## Proposal (2026-12-06, waits on Tom)

Tom: bring in the shared toy bench header; modularize the bench; no confusing things. Proposal: the kitchen sink becomes the desk's Signal panel (accesslab/panels/signal.js). The desk core gives the header, the toy picker, keys and More. Steps: 1 panel shell, same look inside, signal.html redirects to ./?tab=signal; 2 sections become one words row, one view at a time (?view=); 3 a toy change re-inks in place (step()).

Step 1 built, not committed: accesslab/panels/signal.js frames signal.html?embed; desk.config adds the Signal tab and drops the Signal kit link; signal.html redirects bare visits to ./?tab=signal; --ks-vh stops the fitted frame's vh loop. Toy change re-inks in place; frame height holds.

Step 2 done (2026-12-06): one view at a time. The desk's Signal tab shows a words row (Beats, Parts, Gates, Annex, Type, Ink); ?view= and the desk keep hold the pick. Idle views sit off-screen with their layout, so the live bar measures its real width.

Sheets view done (2026-12-06): four stages, each with its own real bar and one sheet open (Settings, How to play, Tray, Dev); Open all reopens them. Order: Beats, Parts, Sheets, Gates, Annex, Type, Ink.

Gates tightened (2026-12-06): Approved and Live side by side; the candidate cell shows only with ?vs=. Gates view 2,573 px to 1,076 px at 1280 px.

Type and ink merged (2026-12-06): one view; tokens as a swatch grid with a hairline on each swatch, so --bg and --ink show. ?view=ink opens it.

Organized by part (2026-12-06): Parts, Live (was Beats), Sheets, Gates, Annex, Type and ink. Parts opens first; an old ?view=beats opens Live.

## Summary of Changes

The kitchen sink is the desk's Signal tab, a judging bench in six views: Parts, Live, Sheets, Gates, Annex, Type and ink. It uses the real sg- parts and shared/signal.css. The live bar and the sheet bars remount for each toy and take their listeners off; only the live bar takes keys. The phone pass, the tag line, the real annex embed and the ?vs candidate slot are in. Tom signed it off on 2026-12-06.
