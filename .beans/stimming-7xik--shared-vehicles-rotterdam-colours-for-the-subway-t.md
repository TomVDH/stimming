---
# stimming-7xik
title: 'Shared vehicles: Rotterdam colours for the subway train'
status: completed
type: task
priority: normal
created_at: 2026-12-28T08:56:43Z
updated_at: 2026-12-28T09:18:09Z
parent: stimming-9y5h
---

Rotterdam Centraal in Transit hub asked for it (its chat, 2026-12-28; plan in stimming-9wkx, which records Tom, 2026-12-27: "Yes, real style": the real look, with no names, numbers or logos).

Waits for Tom's yes for the module (AGENTS.md rule 3). One vehicle at a time; Tom judges each by eye.

Known so far, from the web (2026-12-28), not yet checked against photos:
- The city's trams came in a silver-grey finish from 2003.
- The region's fast lines use red and grey.
- The city's colours are green and white.

Before the build: look at photos of the real vehicle and write the colours here.

- [x] Tom's yes (2026-12-28: "Yes, subway next")
- [x] Photos checked, colours written here
- [x] `subCab` and `subMid` take livery `rotterdam`; the plain look does not change
- [x] The Vehicles card offers it
- [x] A test and the doc line in `shared/AGENTS.md`
- [x] Tell the Rotterdam chat

## Summary of Changes

The colours come from six photos on Wikimedia Commons (looked at only, nothing copied): silver body, grey-green doors with narrow windows, a black window band, a dark grey roof, a dark grey block with a red stripe under and over the windows. On the photos red is always on the right for a person beside the train, so each side has its own order. One photo, on line B, shows a newer train with red doors; this livery has the grey doors of the photos on lines D and E, the lines at Centraal.

The front is its own (`slope()` in `subway.ts`): it leans back from the bumper, with a wide windscreen, a dark roof edge with a grille and a lamp, a round-backed black side window, round lamps, and a skirt that opens for the coupler. The size, the doors and the cars are those of the shared train.

The other liveries have the same geometry and colours as before, compared point by point. Checked on the Vehicles card on WebGPU. Not checked: in Transit hub.
