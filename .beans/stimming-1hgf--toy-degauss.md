---
# stimming-1hgf
title: 'Toy: Degauss'
status: in-progress
type: feature
priority: normal
tags:
    - toy:degauss
created_at: 2026-12-13T10:24:21Z
updated_at: 2026-12-13T12:16:02Z
---

Idea 359, size S. The picture wobbles in rainbow, then folds to one dot.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

## Plan (draft, 2026-12-13; nothing built)

**Look.** One colour CRT face, close up, filling the stage: the bulged glass, the mask's dot triads visible near, a quiet picture on it (a test card or the toy's own channel). Time-based idea: the set drifts out of purity over time (soft magenta and green blotches creep in from the corners, as a mask magnetises). Press Degauss: the relay thunks, the picture swims in rainbow rings that wobble at mains rate and decay over about 2 s, then the picture settles clean. Power off folds the raster to a line, then to one bright dot that fades.

**Real reference (from what a degauss does).** A coil round the tube rim gets a decaying AC pulse (about 1 to 2 s). The steel shadow mask holds stray magnetism; it bends the beams onto the wrong phosphor, so colour goes wrong in patches. The pulse sweeps the field to zero: rainbow bands ripple and shake, strongest at the edges, then fade. Sound: a hard click and a deep 50 Hz hum that dies away. Photos still to open before build.

**Interaction.**
1. Space or the Degauss button: one pulse. Spam it: the swirl stacks, with a short cool-down as on a real set.
2. Drag a magnet near the face (pointer): local rainbow blotch that stays after you leave. Degauss clears it.
3. Power key: off to a dot; on opens from a dot.
4. Idle: purity drift is slow; the loop sleeps per the standard.

**Technique.** Shader stack type: raw WebGL2, one full-screen pass on `shared/gl.js`. A beam-landing field (a 2D offset per pixel, low-res texture) shifts which phosphor each triad lights. Degauss = that field times a damped sine. Mask choice per real types: dot triads (delta), slot mask, aperture grille.

**Reuse.** `shared/menu/tube.js` already has this CRT: bulge, grille, scan lines, halation, afterglow, power-on from a dot and off to a dot. Copy its fragment logic as a marked Copy in the toy (no shared edit), or lift it to a shared CRT module later in its own bean. `tvtree/src/shaders/screen.ts` and `scope` have scan-line and grille parts too. `sonar` holds nothing to reuse. `shadyos` has no CRT shader worth taking.

**Budget.** Size S. Well under 1 MB: no assets, synthesised sound (Web Audio click and hum).

**Risks.** Fine mask moiré at some zoom levels (needs a mask scale tied to pixel ratio). The rainbow can read as cheap neon if over-saturated. Overlap: the menu tube already does the off-to-dot beat, so the toy must earn its own idea (the degauss swirl and the magnet).

## Tom's answers (2026-12-13)

1. Magnet too: a pointer magnet leaves blotches; Degauss clears them.
2. The picture is one of TV tree's programmes (`tvtree/channels.js`, 155 in `NAMES`). A toy loads only from its own folder and `shared/`: copy the one programme's GLSL in as a marked Copy (no shared edit). Programme: Test card (Claude's pick; Tom may swap).
3. Mask: a choice (dot triads, slot mask, stripe grille).
4. Sound muted by default.

- [x] Ask Tom the opening questions
- [ ] Open reference photos
- [x] Build an MVP and show it early (TV tree test card, three masks, magnet, degauss, power)
- [x] Tom reviews the MVP (2026-12-13: one CRT style, zap, eggs, PBR frame)
- [x] One mask only (dots); drop the choice
- [x] Zap between TV tree's programmes
- [x] Small PBR TV frame
- [x] Eggs: magnet burn-in, tired coil smokes (Tom picked 1 and 2)
- [x] Split the channel shader so the first load is fast
- [ ] Check phone sizes and reduced motion
- [ ] Tom reviews round 2

- GPU safety (Tom, 2026-12-13, via the parent chat): the set starts at 0.45 MP and pixel ratio 1, clean frames raise the budget, a lost context never retries.
