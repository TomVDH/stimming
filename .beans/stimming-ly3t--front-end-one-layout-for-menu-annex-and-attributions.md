---
# stimming-ly3t
title: 'Front end: layout directions for the menu, the annex and Attributions'
status: in-progress
type: spike
priority: normal
created_at: 2026-12-29T10:30:00Z
updated_at: 2026-12-30T03:50:00Z
---

Tom, 2026-12-29: resume the menu layout, attribution layout and annex layout conversation.
Tom, 2026-12-28 (voice): the belt-fed menu is a separate session, "where we're gonna really deep dive on the front end of this entire project".

Found on main, 2026-12-29: the three pages hold three frames. The menu trial runs to the screen's edges, Attributions runs to the gutters, the annex stops at 1040 px in the centre. 150 of 155 annexes hold no words, so their page is empty.

The first two directions, a picture at the right (A) and a picture on top (B), are gone. Tom, 2026-12-29: "kill A and B -- letès come up with at least 10 diretions -- have codex do 10 with the same parameters".
Tom, 2026-12-29: "i like C and some of the other iterations". C is direction 1 now, Dial at the edge.

`feedlab/layouts.html` is a throwaway page. It opens on a grid with a picture of each direction. Each direction shows the menu, a toy annex and Attributions, on real content. One module and one sheet per direction stand in `feedlab/layouts/`; the shared parts are in `kit.js` there. `#14-annex` opens direction 14 at its annex. Nothing in `shared/`, `menu.html`, `credits/` or a toy changes.

Claude's 1 to 11: Dial at the edge, Every toy on one dial, Tuner, Belt, Spines, Wall, Table of toys, Flap board, Two rooms, Projector, Dial at the foot.
Claude's 12 to 21: Frame, Rings, Loupe, Reels, Pads, Pulses, Mixer, Six up, Word wall, Feed.
Codex's, from 22: Type Specimen, Signal Reel, Giant Steps, Open Picture, Twin Dials, Signal Atlas, First Letter, Square Tunnel, Opposite Pages, Branch Lines, Crossing Paths, Colour City, Quarter Turn, Loose Change, Zip Teeth, Long Exposure, Common Letter, Broad Stroke, Pull Strings, Inward Dial, Half Again, Show of Hands.

Claude's 44 to 48, the last five, built from Signal Stim's own parts: Cut out (the intro's flash box, with the toy's logo as the hole), The bar (the toy bar and its ribbon tray), Twelve o'clock (the dial in square boxes), Slash (the bar's / at screen size, between Toys and Vistas), Honeycomb (the series hexagon as the grid).

Tom, 2026-12-29: "Let's do 10 more -- also ensure that all work at full fidelity with anims as our current did".
`live.js` and `tv.js` give every direction the live menu's motion, once: the logo wave, the flash deal, the live icons, the loop in the picture in hand, the wordmark's fidgets, and rest after 15 s. The icons and the wordmark are the menu's own modules.

- [x] Eleven directions by Claude, on all three pages, at desktop and phone size
- [x] A grid with a picture of each
- [x] Attributions: a source shows the toys that use it, from the page's own "Used in" rows
- [x] Annex: a page with words (Pop field) and one without (Pin art)
- [x] Ten more by Codex (`codex-01` to `codex-10`), checked the same way
- [x] The live menu's motion in every direction
- [x] Ten more by Claude (12 to 21)
- [x] Ten more by Codex (`codex-11` to `codex-20`), checked the same way
- [x] The last five by Claude (44 to 48). Tom, 2026-12-29: "5 more deeply basedo n our signal stimming style -- thats it afte"
- [x] Fifteen new ones by Claude (49 to 63): White room, Object, Ledger, Echo, Front page, Shelves, Mosaic, Through the name, Paint chart, Posters, Cascade, Type it, Long column, One at a time, Blocks. Tom, 2026-12-30: "I'd like 15 stylistically useful but divergent ones -- that's it", "no, i meant new ones". 
- [x] One sheet of all 63 with Fave and Reject. Tom, 2026-12-30: "Get all on a sheet so I can mark fave or reject". The marks are in the artifact's database, collection `marks`
- [ ] Tom picks a direction, or parts of several
- [ ] The feed from `stimming-bf7d` moves into the picked menu layout

The toy stills are 512 px squares, so they are soft at full screen. A picked direction with a large picture needs larger captures. Projector and the icon side of Two rooms do not.
Postcards, Pencil sharpener, Robot car park and Sonder have no loop, so they show their still.
