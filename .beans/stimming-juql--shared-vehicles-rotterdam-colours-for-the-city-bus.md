---
# stimming-juql
title: 'Shared vehicles: Rotterdam colours for the city bus and the bendy bus'
status: completed
type: task
priority: normal
created_at: 2026-12-28T08:56:43Z
updated_at: 2026-12-28T09:26:30Z
parent: stimming-9y5h
---

Rotterdam Centraal in Transit hub asked for it (its chat, 2026-12-28; plan in stimming-9wkx, which records Tom, 2026-12-27: "Yes, real style": the real look, with no names, numbers or logos).

Waits for Tom's yes for the module (AGENTS.md rule 3). One vehicle at a time; Tom judges each by eye.

Known so far, from the web (2026-12-28), not yet checked against photos:
- The city's trams came in a silver-grey finish from 2003.
- The region's fast lines use red and grey.
- The city's colours are green and white.

Before the build: look at photos of the real vehicle and write the colours here.

- [x] Tom's yes (2026-12-28: "Yes, buses next")
- [x] Photos checked, colours written here
- [x] `cityBus`, `bendyFront` and `bendyRear` take livery `rotterdam`; the plain look does not change
- [x] The Vehicles card offers it
- [x] A test and the doc line in `shared/AGENTS.md`
- [x] Tell the Rotterdam chat

## Summary of Changes

The colours come from photos on Wikimedia Commons of 2020 to 2025 (looked at only, nothing copied): silver body, black windows and doors, a blue block at the rear that fades in from the front, then a pale line and a red stripe. The same block stands on the roof edge, a small one farther to the front, and one under the windscreen. Red is always toward the rear, on both sides.

The front is its own (`deep()` in `bus.ts`): a deep black windscreen, three round lamps in each dark corner, a plain yellow plate with no text. The roof is higher over the batteries and drops at the rear. On the side with no door the dark band sweeps down to the front corner.

The photos show 12 m buses only. The bendy bus wears the same colours; no photo of one was found. The real bus has two doors; the shared one keeps its three. The size and the doors do not change.

The other liveries have the same geometry and colours as before, compared point by point. Checked on the Vehicles card on WebGPU. Not checked: in Transit hub.
