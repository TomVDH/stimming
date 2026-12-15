---
# stimming-awgs
title: 'Space trio: one Performance group (Look, Battery saver, Detail); no Frame rate row'
status: completed
type: task
created_at: 2026-12-15T01:42:36Z
updated_at: 2026-12-15T01:42:36Z
parent: stimming-dagk
---

Tom, 2026-12-14: "can the film and display options we have across these three toys be standardized and cleaned up -- esp re film mode"; "lets take of fframe rate count"; "GO".

Star Chart, Planetarium, Deep field. Settings > Performance, in this order:
1. Look: Lively, Film. Hint: 'Film: 30 frames a second, a light blend, a touch of blur and a film finish.' Film sets its own rate.
2. Battery saver (toggle): a slower drift, gentler motion, 30 frames a second at most.
3. Detail: Low, Standard, High (replaces the site Quality row).
No Frame rate row. Without Film or saver the toy runs at the screen rate.

- [x] Star Chart: Motion (Lively/Film/Slow) becomes Look + Battery saver; Detail moves to Performance; drop Dev Frames group (fpsCap, frameBlend, motionBlur): shared Film rows cover it
- [x] Planetarium: drop the Frame rate row
- [x] Deep field: Motion Calm becomes Battery saver; Detail replaces quality: true; Look hint
- [x] Old stored values map to the new rows (motion=film -> look=film, motion=slow/calm -> saver on)
- [x] Docs: docs/toys/starchart.md, planetarium.md, deepfield.md
- [x] Build, type check, tests; check each in the Browser pane

## Summary of Changes

- One Performance group in all three: Look, Battery saver, Detail. No Frame rate row.
- Old Motion picks move to Look or Battery saver.
- Deep field: lively follows the screen rate; the saver draws 30, and 15 adrift.
- Open: Star Chart's default TSL renderer has no frame blend or shutter yet, so Film there sets rate and finish only.
- Open: `npm run check` fails in `shared/photon2d.js` (169,36), outside this bean.
- Open: Deep field's slow-frame watch counts its own 30 fps drift as slow (older than this bean).
