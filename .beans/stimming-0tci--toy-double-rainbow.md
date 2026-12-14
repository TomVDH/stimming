---
# stimming-0tci
title: 'Toy: Double rainbow'
status: todo
type: feature
priority: normal
created_at: 2026-12-13T10:23:57Z
updated_at: 2026-12-13T11:44:44Z
---

Idea 346, size S. Drag the sun; the bows rise and fall.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

- [ ] Ask Tom the opening questions
- [x] Open reference photos
- [ ] Build an MVP and show it early
- [ ] Tom reviews

## Plan (draft, for Tom; nothing built)

**Reference** (Wikimedia Commons double-rainbow photos, 2026-12-13): the primary bow sits at 42° and the secondary at 51°, both round the point opposite the sun. The sky inside the primary is brighter. Between the bows is a dark band (Alexander's band). The secondary is fainter and wider, with its colours reversed (red on the inside). Faint pastel bands sit just inside the primary. The bows stand on a dark rain wall, with sunlit ground in front.

**Look**: a low field and a slate-grey rain wall. The sun is behind the viewer, so we see it only as warm light on the field and long shadows. Two bows at their true angles, the dark band between them, the bright sky inside, and faint pastel bands. One frame, no camera moves.

**Interaction (one time-based idea)**: drag up or down to set the sun's height. As the sun sinks, the bows rise into full half-circles and go red at sunset. As the sun climbs, they sink into the ground; over 42° the primary is gone and only a stub of the secondary is left. Left or right moves the sun round, and the bows follow on the far side. Released, the hour drifts slowly. Keys: up and down arrows, R to reset.

**Technique**: Shader type (raw WebGL2, `shared/gl.js`), or Environment type if Tom wants rain and flare. Colour per pixel from the angle to the anti-solar point, using a small Airy-type lookup table for drop size (big drops: bright, clean bows; mist: pale and almost white). The sky comes from `skyAt()` / `dayAt()` for the hour.

**Reuse**: `shared/gl.js` (fitCanvas, whenVisible, quality), `shared/daytime.js` + `sky.js` (sun, sky colour), `shared/precip.js` (rain in the air, optional), `grade.js` and `glow.js` if Environment. No overlap with a built toy (Prism is beams through glass). Closest beans: Sundogs (`stimming-shgk`) and Green flash (`stimming-hsfn`). Share the sun drag with them where it fits.

**Budget**: size S, under 0.5 MB, no assets. Asleep when idle; reduced motion means no drift.

**Risks**: the sun is off-screen, so the drag must read as the cause; a small sun dial in a corner may be needed. The rainbow colour must not look like a CSS gradient: use the physical spectrum and keep it faint. Overlap with Sundogs in look and controls.

**three.js skills (Tom, 2026-12-13)**: checked `threejs-shaders`. The plan stays raw WebGL2 (Shader type), so there is no three.js. Two points carry over: keep the bow colour in linear light and encode it once at output, so mid-tones do not go dark; and debug by writing the angle field to the output first. If Tom picks Scene type, the bows become a ShaderMaterial on a sky dome, ending with the tonemapping and colorspace includes.
