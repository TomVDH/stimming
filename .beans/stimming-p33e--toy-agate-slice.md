---
# stimming-p33e
title: 'Toy: Agate slice'
status: todo
type: feature
priority: normal
tags:
    - toy:opal
created_at: 2026-12-13T10:15:31Z
updated_at: 2026-12-14T20:13:31Z
---

Idea 325, size S. Backlit mineral bands; zoom in without end.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

## Plan (draft, waits for Tom)

- Id: `agate`. Stack type: Shader (raw WebGL2, TypeScript from `agate/src/`). Lab shelf.
- Look: one thin slice held up to a window light, filling the screen. Wall (fortification) bands follow a wobbly cavity outline: clear chalcedony rims, iron-oxide colour bands, a sparkling quartz druse at the core. Light shines through, so thin bands glow and thick bands go dark.
- The time idea: the slice is a record of growth. It grows itself, band by band, from the rim inward over about a minute. The core closes and the quartz sparkles. Then the view sinks into the core and finds a new cavity, which grows its own bands. Zooming never ends because each core holds the next stone.
- Interaction: drag to tilt the slice against the light (band glow and thickness shift). Pinch or wheel to zoom in or out at your own pace. Click to hold the growth.
- Technique: one fragment shader. A distance-to-cavity field (warped SDF from fbm noise) gives the band index; a band table (width, colour, opacity) gives the colours; Beer-Lambert absorption by thickness gives the backlight. Endless zoom: log-scale zoom, two nested seeds crossfaded, like a Droste loop.
- Shader notes (from the threejs-shaders skill, applied to raw WebGL2): GLSL ES 3.00 with `precision highp float`. Mix the band colours in linear light and encode to sRGB once at the end, or the mid-tones go muddy. Use `fwidth` on the band index to antialias the fine bands (core in ES 3.00, no extension). Debug by writing the field value straight to the output.
- Reuse: Opal's layout (`opal/src`: main, render, shaders, sound), `shared/gl.js`, `shared/glow.js` bloom for the druse, `shared/stim.js` page and frame-loop states, `shared/detail.js`.
- Budget: under 150 KB of own files; no textures. 30 fps on a laptop at full detail.
- Risks: bands can read as a plain gradient or a topo map; it needs fine sub-bands and grain. Float precision fails deep in the zoom: the log-scale reseed fixes it. The druse sparkle must not flicker at idle.

## Opening questions for Tom

1. Is the time idea right: the stone grows, then the zoom drops into the next stone?
2. Palette: natural (honey, blue lace, grey), dyed (pink, teal), or one per new stone?
3. Wall bands only, or sometimes water-level bands too?
4. Sound: a soft glassy chime per band, muted by default?

- [ ] Ask Tom the opening questions
- [x] Open reference photos
- [ ] Build an MVP and show it early
- [ ] Tom reviews
