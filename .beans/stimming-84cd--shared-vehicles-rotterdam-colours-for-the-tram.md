---
# stimming-84cd
title: 'Shared vehicles: Rotterdam colours for the tram'
status: completed
type: task
priority: normal
created_at: 2026-12-28T08:56:43Z
updated_at: 2026-12-28T09:07:03Z
parent: stimming-9y5h
---

Rotterdam Centraal in Transit hub asked for it (its chat, 2026-12-28; plan in stimming-9wkx, which records Tom, 2026-12-27: "Yes, real style": the real look, with no names, numbers or logos).

Waits for Tom's yes for the module (AGENTS.md rule 3). One vehicle at a time; Tom judges each by eye.

Known so far, from the web (2026-12-28), not yet checked against photos:
- The city's trams came in a silver-grey finish from 2003.
- The region's fast lines use red and grey.
- The city's colours are green and white.

Before the build: look at photos of the real vehicle and write the colours here.

- [x] Tom's yes (2026-12-28: "Yes, tram first", then "we can do better for the RET tram")
- [x] Photos checked, colours written here
- [x] `Livery` gets `rotterdam`; `tramCab`, `tramHung`, `tramMid`, `tramFold` take it; the plain look does not change
- [x] The Vehicles card offers it
- [x] A test and the doc line in `shared/AGENTS.md`
- [x] Tell the Rotterdam chat

## Summary of Changes

The colours come from three photos on Wikimedia Commons (2007 to 2011; looked at only, nothing copied): silver body, warm grey along the foot of the sides, black window band, a dark green block with a red stripe in front of it, the same block again on the roof edge, green seats, a grey bumper strip.

The first version changed the colours only. Tom: "we can do better for the RET tram". So the livery now also has its own front in `tram.ts` (`bowl()`): a deep windscreen with a round foot between silver pillars, round headlamps with amber lamps over them, a wiper. The skirt hides the wheels. The doors have a solid foot in the two colours. The size and the parts are those of the shared tram.

The other liveries have the same geometry and colours as before, compared point by point. Checked on the Vehicles card on WebGPU. Not checked: in Transit hub.
