---
# stimming-n6cq
title: 'Toy: Bubble ice'
status: in-progress
type: feature
priority: normal
tags:
    - toy:bubbleice
created_at: 2026-12-13T10:24:50Z
updated_at: 2026-12-14T20:07:28Z
---

Idea 350, size S to M. Under lake ice: stacked white bubbles, booming cracks.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

- [x] Ask Tom the opening questions
- [x] Open reference photos
- [x] Step 1: still slab, stacks, drag tilt 
- [x] Tom looks at step 1 (go, 2026-12-13)
- [x] Step 2: the winter grows the stacks
- [x] Tom looks at step 2 (go, 2026-12-13)
- [x] Step 3: tap cracks and booms; the held cold cracks by itself
- [x] Tom: "pretty badly made" (2026-12-13)
- [x] Look redo from the Abraham Lake photo: standing eye, lobed bubbles soft with depth, specks, deep sheets, straight old cracks, hard snow, far shore
- [ ] Tom looks at the redo. Stopped here on Tom's stop order, 2026-12-13. Weak: far rows, near bubbles crumpled, thin shore, ice too grey
- [ ] Tom hears the sound
- [x] Scaffold commit: toys.json, toy doc, annex
- [ ] Tom reviews

## Plan (2026-12-13, not built)

Status: Tom picked, 2026-12-13: slanted view from above; one winter builds the stacks; no flame yet. Stack type: Shader (raw WebGL2). TypeScript. Id `bubbleice`.

**Idea.** One winter in the ice. The ice grows downward. Each gas bubble rises, flattens under it and freezes in. The next one stops below. The stack is the time record.

**Look.** Seen from above, at a low slant, so stacks show their depth. Black-teal clear ice, very dark water. Flat white discs, coins to pillows, in columns. A few long white cracks as thin vertical sheets through the slab. Frosted snow streaks on top. Polar dusk light.

**Interaction.** Tap: a crack shoots out from the finger and booms. Hold on the ice: the cold deepens, the ice thickens, stacks grow faster. Drag: tilt the view for parallax. Idle: rare bubbles rise; ambient stays at 30 fps, then sleeps.

**Technique.** One full-screen pass. Discs are analytic flattened ellipsoids in a slab, ray-tested per column cell, front to back with absorption. Cracks are planes with a ragged mask, drawn in the same march. Surface: faint sky reflection and snow noise.

**Reuse.**
- `shared/gl.js`, shell, `fitCanvas`, site quality.
- Crack sound: `icebreach/sound.js` `crack()` (tick plus falling chirp, a dispersive plate) and its boom. Copy into the toy; a shared module needs its own bean.
- `ice/src/main.ts` shows the in-cube bubble and crack-plane trick; idea only.

**Overlap.** None close. `icebreach` is sea ice broken by a submarine. `ice` is an ice tray. `frost` is window frost, archived.

**Budget.** No assets. Under 100 KB. 60 fps on a laptop; Standard drops resolution and disc layers. No frames when asleep or hidden.

**Risks.**
- Discs read as flat stickers. Fix: parallax, depth tint, bright rim, soft cloudy core. Check this first.
- Black ice on a dark page reads as nothing. Needs the surface glint and reflection.
- The booms need sound, and sound is muted by default. The crack must carry the moment visually.
- Per-pixel disc tests can cost too much on large canvases.

**First step to show.** A still slab with a few stacks, tilt by drag.

**References.** Wikimedia Commons, "Ice bubble formation at Abraham Lake" series (Joli Rumi, CC BY-SA 4.0), look only, not shipped. NASA Earthdata "Leaking lakes": bubble types A, B and C (small dots, merged, large pillows).

## Opening questions for Tom
1. View: slanted from above (my pick), or from under the ice looking up?
2. Idea: one winter that builds the stacks (my pick), or a finished lake you only explore and crack?
3. Flare: may a pricked bubble burn as a methane flame?
