---
# stimming-dk6c
title: 'Shader bench: the Picture chain system (plan step 10)'
status: completed
type: task
priority: normal
created_at: 2026-12-26T09:26:08Z
updated_at: 2026-12-26T09:35:08Z
parent: stimming-sluc
---

Tom, 2026-12-26: 'Go on to step 10: Picture chain'. shared/system-picture.ts, the third system.

- [x] Survey: what toys wire by hand between the picture passes
- [x] shared/system-picture.ts, its signals and its test
- [x] Fronts: takes on Lens, Colour grade and Bloom, grade and depth of field
- [x] Wiring tab and the module reference show the system and its pass order
- [x] Standard and guide

## Summary of Changes

- `shared/system-picture.ts`: `makePicture({ day, weather, from, camera, lensGain, exposure })`. It says the pass order (`PICTURE.order`: bokeh, glow, post3, colour, film, lens). It gives the key light to the lens lights, the toy's exposure in stops to the grade, and `filming`: the grain of `filmGrade()` is 0 while Film draws.
- Two new signals: `exposure` (EV) and `filming` (0 or 1). `FxSystem` gains `gives` and `order`.
- Fronts: Lens takes `key`, `keyColour`, `keyLevel`, `sunShare`; Colour grade takes `exposure`; Bloom, grade and depth of field takes `filming`.
- The Wiring tab, `docs/reference/modules.md` and `docs/reference/shader-use.md` show the system. The standard and the guide have their sections.
- `tests/system-picture.test.mjs`: 9 tests.

## From the survey of nine toys, not in the system yet

- The film clock and `film.reset()` on a cut: Film's own calls; every toy writes the same three lines.
- The depth texture to Film and Bokeh: given when the passes are built, not each frame.
- Bloom's luminance to Film's halation: two toys only (Planetarium, Star Chart).
- Focus and aperture between Bokeh, the operator camera and the lens: the units differ (metres, 1/m).
- Hour to exposure: Sonder, Jet hover and Albedo each have their own formula, so the system takes a recipe and has no default.

## Not done

- No system card on the bench, and no toy uses the system. A toy adopts it in its own chat.
