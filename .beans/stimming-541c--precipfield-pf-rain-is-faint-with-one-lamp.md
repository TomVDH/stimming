---
# stimming-541c
title: 'Precipfield: PF_RAIN is faint with one lamp'
status: in-progress
type: task
priority: normal
created_at: 2026-11-29T06:57:59Z
updated_at: 2026-12-07T09:14:58Z
parent: stimming-3s8z
---

Found in modlab (stimming-eard), Precip tab.

PF_RAIN (start values) draws 1 mm drops over long streaks. pfSpread() spreads their light, so with one lamp at a few metres the rain barely shows. Snow (PF_SNOW) reads well.
The module says Frietkot sets the rain values on its move. No toy uses PF_RAIN yet.

- [x] Record the values the adopting toys pick (2026-12-06, below)
- [x] PF_KINDS in shared/precipfield.js, with a test (Tom: 'Yes, PF_KINDS')
- [x] Tarp wrap takes PF_KINDS: same values, same frame
- [x] Flare stack takes PF_KINDS: same values, same frame
- [ ] Albedo takes PF_KINDS: its drizzle gains flutter 0.05 and rate 2 (visible; Tom's yes)
- [x] FX lab Precip card: a Kind pick loads each PF_KINDS preset; Light 1 is the toys' scale (Tom: 'FX lab card')

## Findings (2026-12-06)

Three toys now use PF_RAIN: Tarp wrap, Flare stack and Albedo. None changes PF_RAIN itself.
Each one lights the drops with its own gain: 2600 × a per-kind gain, at the vCol line.
So the faint start is not a value bug: a long streak spreads one drop's light, as in a camera.

| Copy | Kinds |
|---|---|
| tarpwrap/main.js FALLS | rain, drizzle, downpour, sleet, snow, hail, none |
| flarestack/src/scene/precip.ts | the same table, word for word |
| albedo/src/rain.ts | drizzle, rain, downpour; its drizzle has no flutter and rate |

The FX lab Precip card draws PF_RAIN with no gain and one lamp, so it shows the faint start.
