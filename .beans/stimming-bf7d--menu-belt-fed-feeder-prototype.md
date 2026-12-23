---
# stimming-bf7d
title: 'Menu: belt-fed feeder prototype'
status: in-progress
type: spike
priority: normal
created_at: 2026-12-23T20:50:13Z
updated_at: 2026-12-23T21:43:58Z
---

Tom, 2026-12-23: "I'd like to rework the dial more as a feeder animation (think belt fed) that pops in rolls and then dumps from the right side of the screen, leftward the string of toys for this selection -- they then animate into a grid -- the previews happen on right side of screen as the dial fades out". Also: "the dial as a UI element itself is not working for me right now".
He also splits the shelf: interactive toys, and "the more elaborate visual concept art pieces", often Vistas.

A throwaway page, `feedlab/`. The live menu, `toys.json`, `series.json` and `shared/` do not change.

Tom on the first version, 2026-12-23: "not at all in signal stim style whatsoever -- we still have our grids etc and retain them -- our flash effects and highlight squares -- we get the amount of one reel in amount of icons that align up". And: "I dont want you to waste usage on creating films here".
The second version replaces it. It uses the live menu's parts from `shared/menu/dial.css`: the All Toys grid and cards, the tabs, the deal flash, the white squares, the dial's ring and readout.

- [x] Two groups, Toys and Vistas, with the series as tabs
- [x] One reel per grid row; a reel holds as many toys as line up in that row
- [x] The string runs left as white flash squares; each square becomes its icon in place
- [x] The preview (the shared CRT and the dial's readout) takes the reels' place
- [x] The page opens in a sandboxed app preview, where `history.replaceState` throws
- [x] Reduced motion, phone layout, keyboard, skip

Tom on the second version, 2026-12-23: the series "look awkward and take awful space"; the wordmark centred at the top right; "why do we still have a circular preview", "be a little bolder here"; the feed is slow.
The third version answers these. The page draws the picture itself, not with the shared CRT.

- [x] The preview is the toy's still, full height to the screen's edge, with a dotted left side as on the share cards
- [x] The title is a white highlight box at screen size; the whole picture opens the toy
- [x] The series are a strip of hexes at the right edge, where the reels come from; names open on hover
- [x] The wordmark stands top left; Toys / Vistas are the one large control
- [x] The feed runs in about half a second; Replay and Slow are trial controls only
- [ ] Tom judges the idea
- [ ] Tom rules on which toys count as vistas

Capture: `docs/qa/feeder-2026-12-23.jpg`.
Placed by hand, for Tom to rule: Gas giant dive in Out there, Ice breach in Vistas, Rose window in Light & glass.
