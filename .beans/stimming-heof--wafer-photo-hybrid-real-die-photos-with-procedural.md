---
# stimming-heof
title: 'Wafer photo hybrid: real die photos with procedural detail past photo resolution (spike)'
status: scrapped
type: spike
priority: normal
created_at: 2026-11-29T20:43:27Z
updated_at: 2026-11-29T21:23:52Z
---

Spike for Tom (2026-11-29): the hybrid. A real die photo is the macro view and the first zoom levels. Past the photo's resolution, procedural detail takes over, from the photo's colour and SRAM/logic density. Doodles sit in the metal, with colour from the photo. Prototype in waferphoto/ (noindex, not in toys.json). Raw photos stay in the scratchpad. The procedural wafer/ belongs to another session.

Tom's yes to download the five Commons photos (61 MB) came in this session, 2026-11-29.

- [x] Download five Commons die photos (Tom's yes)
- [x] Tile pyramid for one photo, in waferphoto/ (CC1100, four 2400x1980 quadrants, 2.7 MB)
- [x] Viewer: pan and zoom over the photo
- [x] Procedural detail past photo resolution (awaiting Tom)
- [ ] Doodles in the metal
- [ ] Side-by-side with Wafer hunt for Tom (waferphoto/compare.html, up; awaiting verdict)
- [ ] Logo check, CREDITS.md, size budget

## Notes

First pass, 2026-11-29: the photo holds well to about x15 of fit (2 to 5 screen px per photo px). Past that, generated wires on top of the soft photo read as fake. Zoom caps at 8 screen px per photo px until Tom decides. Doodles not started.

Deep detail, 2026-11-29 (Tom: build real deep detail): a one-time GPU pre-pass stores local dark and bright tones per texel (7x7, outer thirds). Past 1 screen px per photo px, a B-spline threshold on a half-pixel grid gives straight Manhattan edges with chamfered corners. Strong edges get a step-edge outline and a lamp bevel. Metal gets grain and hillocks; field gets faint lower-layer lines and mottle. Zoom to 40 screen px per photo px (about x110). Known: bond-pad interference bands posterize a little; faint blur glow stays in low-contrast zones.

Real-photo detail, 2026-11-29 (Tom: use the photos as sources): generated grain and lines removed. 64 crops of 256 px from the five photos (no logos or text seen) sit in tex/patches.jpg (0.9 MB; total 3.5 MB). Each 6 by 6 px die cell gets a crop matched by busy-ness rank, edge direction and luminance; the crop high-pass luminance is laid over the crisp layout, four cells blended. Detail is gated by the cell busy-ness rank. Known: a bright metal block still takes striped crops; some cell grid shows in dense logic.

Refine, 2026-11-29 (Tom: keep, refine it): cell busy-ness is now a mean second difference, so lone edges score low. Crop detail stays off strong edges (within about 2 px) and off bright wide metal. Cells blend linearly with slow-warped borders; each cell shows a random three-quarter window of its crop; crop content stays straight.

## Reasons for Scrapping

Tom, 2026-11-29: "photo based not working", then chose to scrap the spike. The real photo (CC1100) looked right up to about x15. Past its resolution, none of the three deep-zoom methods convinced: generated wires read as fake, crisp Manhattan edges were plausible but plain, and real-photo crop texture read as patchwork. The prototype folder waferphoto/ was never committed and is deleted. The procedural Wafer hunt (stimming-8qyv) carries on in its own session. Raw photos stayed in the scratchpad; nothing went into the repo but this bean.
