---
# stimming-bhuc
title: 'Spike: the whole Star Chart card burnt in, star-coloured, lightly redesigned'
status: in-progress
type: spike
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-28T09:22:16Z
updated_at: 2026-12-28T23:25:32Z
parent: stimming-f492
---

Tom, 2026-12-28: "can we get a colour surely derived from the su but not that foul flat yellow -- we are looking for a nice and elegant blend, diff colours per stars -- can we burn in the rest and redesign it a little? spike"

The question: how does the whole card look and read when it stands in the picture, and what must Burnt-in titles offer for it?

- [x] Colour: pale letters with a halation in the star's own colour, per star (live, also for the name-only card); a new knob, Halation colour, default 0
- [x] Module: drawnStrip in shared/burnin.ts, a strip from a drawing (text in many faces, charts), additive
- [x] Star Chart: the whole card burnt in (starchart/src/burntcard.ts), by the Dev row Burnt card (spike), off by default
- [x] A light redesign for the burnt card: a tracked name, small tracked capitals for the labels
- [x] Findings, below
- [ ] Tom's look

## Findings

- The page can stay the layout engine: the card is laid out unseen and painted on one strip. Any card style change is then CSS only.
- Small text needs less blur, colour slip and grain than a title. The pass has one set of values a frame, so the name and the readouts share them. A blur that follows the letter size would need a module change.
- One strip and one layer hold the whole card; the pass costs one full-frame draw while the card shows.
- The picture gives the colour: the Sun's card is warm, Sirius's is blue-white. No per-star table is needed.
- Not judged: motion (the burn-on from the top down, the fade), phones, the WebGL2 backend, and the card over a bright disc.

## The page's UI (Tom, 2026-12-28: 'can we exceptionally apply the same fitler to the entire UI'; 'burn the article card as well -- same for the nugget bar')

- [x] The bar, monogram, rail, nudge lines, trays, sheets and the article take the look from an SVG filter (starchart/src/burntui.ts), by the same Dev row
- Finding: the page's UI cannot go through the pass as the card does. It has rotated parts, pseudo-elements, hover states and sheets; a painter for all of that is a large job. A filter covers every part at once and leaves clicks alone.
- Finding: a colour slip in the filter turns the UI's dark outlines into double letters; it is out.
- Finding: the filter's grain is still, and it is not under Film's shutter. It is an imitation.
- Not judged: the cost of the filter while a sheet scrolls or a slider moves.
- Tom, same day: 'S-tier toys wil lget special burn in effects (gas giant etc)'.

- Tom, 2026-12-28: 'turn the burnt in ui off for now for prod -- ut we will iterate on it further'. The spike runs only under ?dev; a stored Dev row cannot turn it on in the plain page. The burnt name (stimming-ksja) stays live.

- Tom, 2026-12-28: 'Tune the burn-on'. Dev rows Burn-on time, Burn-on edge and a Replay button; the defaults are as before (1.5 s, 0.14). Stills at 6 s show the lines come up from the top. Finding: the card leaves at its own time, so a long burn-on can end before the last line.

- Tom, 2026-12-28: 'Keep the defaults'. The burn-on stays at 1.5 s with an edge of 0.14.

## The article through the pass (Tom, 2026-12-28: 'Yes, the article')

- [x] starchart/src/burntart.ts paints the article's text in view on one strip; burntink.ts holds the text helpers it shares with the card
- Finding: the page's dark ground (.cat-art::before) lies over the canvas and dimmed the burnt text unevenly. It is off for the burnt article; the pass's own shade stands in.
- Finding: with that ground off, lines that cross the bright disc are harder to read.
- Finding: a bar with dark text (an egg's title, a wipe, the name's flash) is painted as a bar with the text cut out.
- Finding: the strip is made again at each scroll step. The cost while scrolling is not measured.
- Photos and the source link stay page parts with the filter.
- Not judged: the open and close motion, scrolling by hand, a phone.

- Tom, 2026-12-28, on the article through the pass: 'shae way too strong looks like shit -- undo'. Undone: the article is a page part with the filter again, on the page's own dark ground. burntart.ts and burntink.ts are gone. Lesson: the pass's shade behind a block as large as the article reads far too strong.
