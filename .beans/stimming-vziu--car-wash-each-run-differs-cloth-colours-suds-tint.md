---
# stimming-vziu
title: 'Car wash: each run differs: cloth colours, suds tint, which lamps fail'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:13Z
updated_at: 2026-12-25T19:07:57Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** Every run is the same wash. `run/colour.ts` holds fixed colours and a fixed list of failing lamps.

**Change:** Draw a small set of values at Proceed: cloth colours from the faded set, suds a touch warm or cool, which tube stutters.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

Tom, 2026-12-13 (first-wave answer 2): each run differs: brush colours, foam colour, light, one strange event. The doc rules out coloured triple foam; suds stay white.

- [x] Tom picks it (2026-12-25: "Each run differs")
- [x] The change, alone: at Proceed the run takes one suds tint, warm, plain or cool, never the last run's (`pickRun()` in `carwash/src/run/colour.ts`, `uSuds` in `carwash/src/post/pane.ts`). Before the first Proceed the tint is plain.
- [x] A look in motion; Tom's verdict (2026-12-25: "Keep, close the bean")
- [x] Toy doc updated

2026-12-25, cloth trial, taken back: four faded cloth sets, one picked at Proceed. At the Brushes stop the glass is white with suds and the cloth lies on it as white fans; the dye does not show. At the Mitters stop the glass is also covered. The dye shows only in small gaps, so a new set does not read as a different run. Not committed. The suds tint covers the whole glass and is the part of this bean most likely to read.

Looked at the Foam stop after a real Proceed, Strange None: the warm tint shows as cream suds over the whole glass. The cool tint is not looked at. A Dev jump from the shot does not pick a tint. No console errors; no carwash type errors.

Tom, 2026-12-25: keep the tint, make it weaker. The tint is now half as strong. Looked at the Foam stop after a real Proceed: the cool tint shows, faint. The weaker warm tint is not looked at.

2026-12-25, the lamp: at Proceed one tube arch takes the stutter, soak, foam or rinse, never the last run's (`pickLamp()` in `carwash/src/run/lights.ts`). Before the first Proceed it is the foam arch, as before. The dim wax tube and the dead tubes stay. Looked at the Entry stop after a real Proceed: the run plays, no console errors, no type errors. A dip lasts 0.06 to 0.16 s, so no still shows it; Tom judges it in motion.

## Summary of Changes

- At Proceed the run takes one suds tint: warm, plain or cool, at half the first strength, never the last run's.
- At Proceed one tube arch takes the stutter: soak, foam or rinse, never the last run's.
- The cloth colours stay fixed: the trial did not read and is taken back.
- The toy doc says both.
