---
# stimming-wvrn
title: 'Toy: Night-shining clouds'
status: todo
type: feature
created_at: 2026-12-13T10:24:04Z
updated_at: 2026-12-13T10:24:04Z
---

Idea 344, size S. Electric blue ripples high in the sky after dusk.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

## Plan (draft, not built)

References (Wikimedia Commons, noctilucent clouds): fine herringbone ripples and long bands, silver-white to electric blue, in a low arc over the north horizon. Only the high layer glows. Low clouds and land stay black silhouettes or a dull pink.

- **Look:** Late summer twilight, looking north at a low dark horizon (a flat shore line, maybe a still tidal flat that reflects). A deep blue gradient shades to a thin orange band. A wide sheet of ripples about 80 km up sits in that band. The ripples glow only where sunlight still reaches them.
- **The one idea (time):** The sun sinks. You drag or scrub the sun's depth below the horizon, from 0 to 18°. The clouds are not visible at 0 to 6° (the sky is too bright). They glow at 6 to 16°. Earth's shadow comes up through the sheet from below and switches it off band by band. Let go and the night runs on at real speed or slower. It comes back in the morning on the other side.
- **Interaction:** Drag on the sky to set the sun's depth (Space plays and pauses the night). A small optional extra: the wind turns the ripple bands. No other toys on the stage.
- **Technique:** Shader stack (raw WebGL2, `shared/gl.js`, full-screen triangle). The sky comes from `shared/atmosphere.js` `skyLight` with the sun below the horizon. A thin layer at 82 km gets a ray-sphere hit per pixel. Ripples are crossed domain-warped sine bands times fbm (from baked `shared/cloudnoise.js` noise). The light is a shadow test: is this point of the layer still in sunlight, and how far along the Earth's shadow cone is it. Forward scatter makes it brighter toward the sun's azimuth. Stars fade in from `daytime.js`. No three.js.
- **Reuse:** `shared/atmosphere.js` (twilight sky), `shared/cloudnoise.js` (noise), `shared/daytime.js` (eased clock, stars), shell and Signal Stim. Read only. No edits in `shared/`. Window seat and Star Chart have sky parts but no noctilucent layer. No overlap with Sundogs, Green flash or Earthrise (sibling beans), except a common twilight palette.
- **three.js skills (Tom, 2026-12-13):** I checked `threejs-shaders`. The plan stays on raw WebGL2, because the toy has no 3D scene. From the skill: compute the light in linear colour and encode to sRGB once at the output, so the dim blues do not crush. Log the compiled shader source when a shader fails. If Tom wants three.js, the same shader goes into a `ShaderMaterial` with the tone-mapping and colour-space includes at the end.
- **Budget:** Under 300 KB, no assets. 30 fps at 1280 px and on a phone. Sleep when the night holds still.
- **Risks:** The ripples can look like plain cirrus or an aurora (Fjord aurora was cut). That needs the fine herringbone at two scales and the shadow edge. The electric blue can go neon (DESIGN: no wall-to-wall neon). Keep it silver-blue and dim. `atmosphere.js` deep-twilight colour needs a check at 6 to 16°.

- [ ] Ask Tom the opening questions
- [ ] Open reference photos
- [ ] Build an MVP and show it early
- [ ] Tom reviews
