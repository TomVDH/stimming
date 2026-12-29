---
# stimming-oujn
title: 'Star Chart: article layout, refined from the original'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-07T01:58:07Z
updated_at: 2026-12-14T20:11:16Z
---


Tom, 2026-12-06: 'we have not decided on layout -- our original was a good starting point'. The on-stage article as of d34fd822 is the base. One change at a time, each judged live on Vega. The settled layout later goes to shared/catalog (own bean, Tom's yes).

- [x] Tom picks the first change: type rules and copy markup; the Signal entry stays (Tom, 2026-12-06)
- [x] Build it behind the Dev row Article, New type rules (`.art-v2` in article.css)
- [x] Tom judges live on Vega: 'Keep, commit'; the rules are the default, the Dev switch is gone
- [x] Doc line in docs/toys/starchart.md
- [x] Card and article match: the name in B612 caps on both (Tom, 2026-12-06: 'what if we do main title in airbus all caps')
- [x] No stroke on any card or article text; the halo only (Tom: 'black outlines is ONLY for the signal bar and main menu bar'); DESIGN.md edge rule updated

## Minimal pass (Tom, 2026-12-06: 'focus on minimalism, good placement of the scale graph and the constellation graph')
- [x] marks.js: the size chart and the constellation, shared by card and article
- [x] Card: constellation over the name; one other name with its culture; distance, mass, catalogue on one line with no labels; the size chart beside its ratio in words
- [x] Article: the same top; quiet facts list in mixed case; fun facts as two plain lines; names as one run; eggs as a line; no section heads, no numbers, no dotted rules
- [x] Tom judges live on Vega

- [x] Card on one axis (Tom: 'better alignment and layout ... beauty and elegance'): the charts and the keycap end at it, every word starts at it; Lyra's box hugs its drawing
- [x] Tom judges the card; the article follows

- [x] Card: the size row moves to the top (Tom, 2026-12-06)
- [x] Article: the top (constellation, name, type, size) scrolls out with the text (Tom, 2026-12-06)
- [x] The size chart for a star far larger than the Sun reads as a dot and a straight line (VY CMa, 1,420 R☉): Tom kept the older wide chart

- [x] The fact table stands out: bold larger values, full-strength labels (Tom, 2026-12-06)
- [x] Other names for every object that has them: 20 of 51; sources in the notes folder
- [x] Tom judges the table and the names

- [x] Keycap smaller (1.6em) and on the gutter's left line, with the Sun dot (Tom, 2026-12-06)
- [x] All possible info first (Tom, 2026-12-06): fun facts for every object, more other names, a constellation chart for every object with a sky place
- [x] Test every article part in the pane before the commit
- [x] Later, own beans: the card and article become one shared module for Planetarium and Deep Field (Tom, 2026-12-06: 'this info and article card is a shared module'). shared/catalog/ already holds Planetarium's card and article: merge into it. A shared/ change needs its own bean and Tom's yes.

- [x] Card on one left edge, no gutter; the size ratio back as ☉ 1 : k (Tom, 2026-12-06)

- [x] Constellation charts for 47 objects: 31 IAU figures, Hipparcos positions; an object off the lines is ringed at its own place
- [x] Credits row for the figure data (Stellarium modern_iau lines, CC BY-SA 4.0; Hipparcos): Tom: 'Good, commit'

- [x] Fun facts for all 51 objects (95 facts; sources in the notes folder)
- [x] Follow-up: Gaia BH1 may no longer be the nearest black hole (Gaia DR4, Dec 2026); Hubble V1's wiki link is a dead page. Done 2026-12-07: Gaia BH21 (ESA, about 650 ly) is now the nearest; Gaia BH1 reads the first sure dormant black hole round a sun-like star, the nearest known until 2026. Hubble V1 has no Wikipedia article: the link goes to NASA, and the shared article names a link by its site.

- [x] Other names widened: 38 of 51 objects; designations last; the card shows only real names
- [x] Constellation on top of the card (Tom, 2026-12-06); article chart no longer clipped
- [x] Every article part tested on all 51: no errors, no overflow

- [x] Article reading text (text, fun facts) in Iosevka Term Slab (Tom, 2026-12-06)
- [x] Adopt the shared type roles: same faces and sizes as shared/type.css; the tx- classes come with the shared-module bean

- [x] The article reads the size out in full (radius, diameter, × the Sun's width); the graph stays on the intro card only (Tom, 2026-12-06)

- [x] Card: the size graph under the name and class (Tom, 2026-12-06)

## Summary of Changes

Card and article finished in 225caa38. The shared module landed in 06b40f7f under stimming-0gb2. Gaia BH1 and Hubble V1 facts fixed 2026-12-07 (Tom: ok).
