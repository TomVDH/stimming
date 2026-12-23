---
# stimming-skse
title: 'FX lab: Water, Weather and Clouds to the Lens standard'
status: in-progress
type: task
priority: normal
created_at: 2026-12-23T06:46:00Z
updated_at: 2026-12-23T09:00:00Z
parent: stimming-62n2
---

Tom, 2026-12-23: a full investigation of the ocean card, "get that one finished up", and the Lens, Camera and Film cards' "way better menus, diagrammes etc with illsutrative settigns" brought to ocean, weather and clouds.

- [x] Sea: groups Sea state, Foam, Foam simulation, Colour, Geometry; idle settings hide (`seaIdle()`); labels are the standard terms
- [x] Sea: figures (`fxlab/seafigs.js`), Sea state buttons by WMO code table 3700, readout
- [x] Lake: figures for wave groups and rain rings
- [x] Weather: groups Storm and Fog, figures, Conditions buttons, readout
- [x] Clouds: one front for both models (`shared/clouds-fx.ts`), figures, Sky cover buttons, readout
- [x] Panel: Reset takes the open model's numbers; a button goes out when a slider leaves its preset; a name in a figure opens its group
- [x] Storm Passage has its Play button back
- [x] Tests, docs
- [ ] Tom's look, in a browser: nothing here was seen in one

The sea's picture does not change, so SEA_VERSION stays at 33. The short waves' push still runs off the crests (stimming-d5o6); the wave profile draws it as it is.
