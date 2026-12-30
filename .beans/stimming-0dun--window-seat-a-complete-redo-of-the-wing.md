---
# stimming-0dun
title: 'Window seat: a complete redo of the wing'
status: completed
type: task
priority: normal
tags:
    - toy:window
created_at: 2026-12-23T07:25:08Z
updated_at: 2026-12-23T10:23:40Z
parent: stimming-ontp
---

Tom, 2026-12-23: "Can we like completely redo the wing by the way"

## Today

- `window/src/wing3.ts` builds the wing in code. The skin is one flat grey with thin seams, so it reads as a plain board.
- By day and at dusk the paint shows almost no form, wear or change of material.
- The wing's edges show steps in the pane. The outside target is 0.67 to 0.75 of the screen size.

## Keep

- Flaps, aileron and spoilers that answer the bank; the bend of the wing
- The wing light, tip strobe, nav light, wicks and St Elmo's fire
- The fog on the wing, the wet paint, and the wing in every seat

## Proposed order: one visual change at a time, with Tom's look after each

- [x] 1. Shape (built 2026-12-23; Tom: "Start the skin"): a new planform, a fuller section, a real leading edge with slats, flap gaps with depth, new fairings and winglet
- [x] 2. Skin (built 2026-12-23; Tom's look is open): a bare grey middle, paler slats and spoilers, rivet lines, panels, walkway lines, small stencils, stains
- [x] 3. Light (built 2026-12-23; Tom's look is open): sun, sky and cloud light that show the curve; clean edges
- [x] 4. Moving parts (built 2026-12-23; Tom's look is open): the same answers to the bank, on the new shape
- [x] Docs, phone sizes and speed (speed: judged live by Tom only, no number)

## Open

- [x] Tom says yes to the order (2026-12-23: "Start the shape")

## Notes, step 1

- window/src/wingplan.ts is new: outline, section, bend and winglet as plain numbers. The ray tests in main.ts sample it.
- The outer skin and the winglet are one loft, so no joint shows.
- The skin's waviness went from 0.035 to 0.012. The larger value made blots where a low sun grazes the skin.
- At a low sun, the aft part of the wing now falls into its own shade.
- Edges still show steps, and the slat line breaks into dots at Noon. Step 3 covers both.
- Speed is not measured.

- [x] Tom's look at the shape (2026-12-23: "Start the skin")

## Notes, step 2

- window/src/wingskin.ts is new. It holds the skin shader and the stencil sheet; wing3.ts keeps the shape and the light.
- Rivets draw only where a pixel covers less than 3 cm, so they show near the window and fade far out.
- The stencils read "NO STEP" and "DO NOT WALK OUTSIDE THIS AREA", in Helvetica Neue Bold.
- The dotted slat and spoiler lines at Golden hour and the stepped edges are still there. Step 3 covers them.
- Speed is not measured.

- [x] Tom's look at the skin (2026-12-23: "continue")

## Notes, step 3

- Edges: the wing camera moves by less than a pixel each frame, and the resolve pass averages the frames. With reduced motion it stays still.
- The thin joint rims take no direct light from a low sun, so the dotted lines are gone.
- The baked sky that the paint mirrors is clear. The clouds' light now goes in by hand, bright at the horizon and weak above it.
- The dry paint has more gloss. Land returns a third of the sun, a closed cloud deck two thirds.
- Seen at Morning, Noon, Golden hour, Dusk, a foggy Afternoon and a Night storm, and at both phone sizes, with no console errors.
- Speed is not measured.

- [x] Tom's look at the light (2026-12-23: "Looks right")

## Notes, step 4

- The answers to the roll are as before. The aileron and the spoilers rise on the wing that drops.
- Measured with the wing plan: at 12.6 degrees up, the aileron's nose touched the lip at its inboard end. It now stops at 11.5.
- The short light and dark dashes in the spoiler gaps are gone. The sun reached the flap nose there; a dark seal on each spoiler now fills the gap.
- Seen in a hard roll at Morning (also leaning in), Noon, Golden hour from the right aft seat and a Dusk storm, and at both phone sizes, with no console errors.
- Speed is not measured.

- [x] Tom's look at the moving parts (2026-12-23: "Looks right")

## Summary of Changes

- The wing is new: shape in window/src/wingplan.ts, skin in window/src/wingskin.ts, meshes, light and movement in window/src/wing3.ts.
- Four steps, each with Tom's yes: shape, skin, light with clean edges, moving parts.
- docs/toys/window.md describes each part. tests/window-wing.test.mjs checks the shape.
- The frame rate has no measured number: the pane was hidden in every session. Tom was asked about the look and the smoothness of the roll, and said "Looks right".
