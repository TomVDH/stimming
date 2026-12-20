---
# stimming-hdu6
title: 'FX lab scenes 2: Albedo with a white terrace'
status: in-progress
type: task
priority: normal
created_at: 2026-12-20T07:28:23Z
updated_at: 2026-12-20T13:01:11Z
parent: stimming-nbht
---

Plan: docs/plans/fxlab-scenes.md. Opens 17:10, scattered cloud. Three looks, each with Tom's yes.

- [ ] a. City, terrace, haze, physical sky
- [ ] b. Mirrored bay, ferry, night lamps, weather, fog
- [x] c. Cloud deck and its shadows (Tom: "these clouds are great")
- [ ] Film and Lens offer it (with the FX front session)

Look a is built and runs on both backends. It waits for Tom's yes.

## 2026-12-20

Tom: the quay view and the far city look remarkable; concrete to be real PBR, less flat; the time of day needs realistic scattering.

- [x] Terrace on the shared surface materials (stimming-qmbl)
- [x] Town haze layer, tower shadows in the haze, sunset from the many-bounce table (stimming-fmf5)
- [ ] Tom's look at both
- [x] Night and dawn after the new sky

## 2026-12-20, version switch

Tom: "can we get a version switcher here too to check out the diff between whwat we started with vs what we currenly got". The scene page has Version: Start, Now; V steps through them, and the hour carries over. Start is commit bf650234e, built by `tools/scenewas.mjs`. Checked on WebGPU; Now also on WebGL2 at sunset, night and dawn.

## 2026-12-20, clouds and moon

Tom: "white disc that's weird": the moon was a blurred blob from sky-tsl.ts night(). The scene now draws a moon of its own size, with a glow and its light on the water. sky-tsl.ts is unchanged (the Sonder session holds it). The night fill starts at 4 degrees down, which closes a black gap after dusk. Checked on WebGPU at noon, sunset, dusk, night and dawn, and on WebGL2 at 17:10 and 21:32.

## 2026-12-20, railing distance

Tom: "Can we get a new slider for this scene -- distance between camera and the bannister of the quay". The knob rail moves the Wide view from 0.6 to 13 m; 7.5 m is the old place. Medium and Close keep their own.

## Open when the chat closed, 2026-12-20

Page: fxlab/scenes/spike.html?scene=albedo.

- [ ] Look a: Tom liked the quay view, the far city and the sky ("sky good for now"). He has not said yes to the PBR concrete or to the whole look
- [ ] Look b, not built: the city mirrored in the bay (water-tsl.ts with three's reflector(); sky-tsl.ts and water-tsl.ts are read, never edited), a ferry with a speed knob, night lamps along the far shore, weather, fog
- [ ] Film and Lens cards: they still open on the dockyard and the test chart. Albedo must join their scene pick, and become the default when Tom says so
- [ ] Grade, Output (tone mapping), Daytime and Sky cards on Albedo: not started
- [ ] Open and close the scene ten times; renderer.info.memory must return to its start. Not checked
- [ ] Frame time on both backends: not measured, it needs a slot from Tom
- [ ] The Version switch and tools/scenewas.mjs: Tom decides whether they stay
