---
# stimming-5l9k
title: 'Toy: Koi pond'
status: todo
type: feature
created_at: 2026-12-13T10:15:33Z
updated_at: 2026-12-13T10:15:33Z
---

Idea 322, size M. Touch the water; koi come and the ripples bend them.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

- [ ] Ask Tom the opening questions (drafted in the plan below)
- [ ] Open reference photos
- [ ] Build an MVP and show it early
- [ ] Tom reviews

## Plan (draft, 2026-12-13; nothing built)

- **Look.** Straight down into a small garden pond, dusk to night. Dark green-black water, a pale stone floor in the shallows, a few lily pads and fallen leaves floating. Six to nine koi from real varieties (kohaku, sanke, showa, ogon, asagi), each with a soft shadow on the floor.
- **Time idea.** Feeding is a beat: a touch drops a ring. Koi are slow to notice, turn one by one, and gather at the ring; mouths break the surface and make their own small rings. Leave the pond alone and they drift back apart over about a minute. The ripples refract the fish, so a koi under a ring wobbles and splits.
- **Technique.** Shader type, raw WebGL2 on `shared/gl.js`, TypeScript in `koipond/src/`. A height-field ripple sim on a small grid (the pool ripple step); the surface normals bend a 2D lookup of the fish layer and floor below; Fresnel sky tint and a sun glint. Koi are 2D bodies drawn into the under-water layer: a spine of 10 to 12 joints that bends as it swims, a fin pair and a flowing tail. Steering: wander, separation, seek the nearest food ring.
- **Reuse (read only).** `pool/src/main.ts`: ripple solve, settle-and-stop, caustic idea. `shared/water.js`: Fresnel and glint. `aquarium/fish.js`: food, fear and school state. `shared/stim.js`: shell, quality, idle, sound kit.
- **Budget.** Under 1 MB; no textures, procedural skin patterns. Idle: the sim stops when the water settles and the fish rest (slow drift at a low frame rate, or a full stop under reduced motion).
- **Risks.** Koi skin patterns that read as blobs (fix: check against photos; one pattern seed per variety); fish that swim like arrows (spine wave plus slow turns); ripple and fish refraction cost on phones (small grid, half-resolution sim).

## Opening questions for Tom

1. Straight down (flat, Shader type) or a low angle from the bank (Scene type, three.js)?
2. Food pellets on touch, or only a ripple and the koi come out of curiosity?
3. Sound: a soft plop and water, muted by default as usual?

## three.js skills check (2026-12-13)

Read `threejs-shaders` and `threejs-performance` (they target r186; the Scene stack is pinned at 0.170 and the Compute stack at 0.186.1, so check each API against the pin).
- Flat view (raw WebGL2): no change to the plan. The performance rules still apply: cap the pixel ratio, allocate nothing per frame, stop the loop when the pond settles.
- Bank view (Scene, three.js): koi as one InstancedMesh with a ShaderMaterial that bends the spine in the vertex shader (one draw call for all fish). The water is a plane whose ShaderMaterial reads the ripple height texture. End each fragment shader with the tonemapping and colorspace includes. Compile shaders during load, before the first frame.
- WebGPU and TSL are not needed: six to nine fish and a small ripple grid are far below the Compute threshold.
