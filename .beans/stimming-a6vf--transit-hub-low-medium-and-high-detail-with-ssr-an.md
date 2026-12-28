---
# stimming-a6vf
title: 'Transit hub: Low, Medium and High detail, with SSR and HBAO'
status: todo
type: task
created_at: 2026-12-28T01:15:49Z
updated_at: 2026-12-28T01:15:49Z
parent: stimming-vjj3
---

Step 2. Tom, 2026-12-27: "we need to revise our ray tracing and hbao and global illumination -- we should have ssr for low and medium detail etc".

## Today (read from the code)

- One switch, "GI and ray tracing". On: bounced light from probes (`probes.ts`), traced shadow edges (`shade.ts`), traced reflections on vehicles and a true mirror in puddles (`rays.ts`, `puddle.ts`). Off: the soft light worked out once (`soft.ts`), the shadow map, and no reflections at all.
- No contact shade from the picture (SSAO, HBAO or GTAO) at any setting. No screen-space reflections either.
- The shared Screen light module (`screenlight-tsl.ts`: SSGI, GTAO, SSR) runs on WebGPURenderer with three.js 0.186.1 only. This toy runs WebGLRenderer with 0.170, so it cannot use it.
- Quality (site) sets the number of pixels only.

## Proposal

| | Low | Medium | High |
|---|---|---|---|
| Light | Soft light, worked out once | The same | Bounced light from probes |
| Contact shade | None | HBAO, half size | HBAO, half size |
| Shadows | Shadow map | Shadow map, wide soft edge | Traced edges |
| Reflections: vehicles, wet street | SSR, few steps, half size | SSR, more steps, with the sky as the way out | Traced, and the puddles' true mirror |
| Pixels | Fewest | As Standard now | As High now |

- One row "Detail" in Settings, Picture, takes the place of both the switch and Quality. Saved choices move over.
- SSR and HBAO are one new shared module for WebGLRenderer, with a front, a Shader bench card, its wiring and a code sample. One depth and normal picture serves both.
- What SSR cannot show: anything outside the picture or behind another thing. There the sky's colour takes over.

## Steps

- [ ] Tell the Shader bench chat before the shader work starts
- [ ] The shared pass: depth and normals, HBAO, SSR; card and test
- [ ] Medium in Classic; Tom's look
- [ ] Low; Tom's look
- [ ] The Detail row in all places; the old switch goes
- [ ] Time all three levels in a free run, with Tom's saved settings
