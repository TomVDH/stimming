---
# stimming-hdu6
title: 'FX lab scenes 2: Albedo with a white terrace'
status: in-progress
type: task
priority: normal
created_at: 2026-12-20T07:28:23Z
updated_at: 2026-12-20T10:03:42Z
parent: stimming-nbht
---

Plan: docs/plans/fxlab-scenes.md. Opens 17:10, scattered cloud. Three looks, each with Tom's yes.

- [ ] a. City, terrace, haze, physical sky
- [ ] b. Mirrored bay, ferry, night lamps, weather, fog
- [ ] c. Cloud deck and its shadows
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
