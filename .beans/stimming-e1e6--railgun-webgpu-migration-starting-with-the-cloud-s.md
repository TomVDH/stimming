---
# stimming-e1e6
title: 'Railgun: WebGPU migration starting with the cloud scene'
status: todo
type: task
priority: high
tags:
    - toy:railgun
created_at: 2026-12-20T10:02:58Z
updated_at: 2026-12-20T10:09:02Z
parent: stimming-5djl
---

Tom wants WebGPU and shared FX, clouds first. Supersedes the keep-WebGL recommendation from stimming-gxfd. Coordinate with stimming-h45e and stimming-qrvl.\n- [ ] Prove the existing camera and skyline with shared backend, daytime, sky-tsl, volnoise-tsl and shared deck. Test sun extinction, ridge occlusion and a moving asteroid trail.\n- [ ] Collapse the old card, probe, layer and storm pass controls into shared Dev rows. Preserve storm flashes and impact lighting.\n- [ ] Port terrain, gun, asteroid, shot, debris, ship and sight.\n- [ ] Adopt shared flare-tsl, three-post-tsl and film-tsl. Verify fallback, frame time and reduced motion.\n- [ ] Tom reviews the cloud look in the toy before cutover.

Tom, 2026-12-20: “the marched storms here btw are fucking great -- we need to defs retain those”. Marched storms ON is the visual reference. Preserve the cell field, wind, internal lightning, bolt, rock and blast lighting, depth against ranges and half-resolution composite. A distant deck is a separate layer. Prove storms first.

Handoff, 2026-12-20: Tom assigned the WebGPU port to Claude. Astra completed baseline investigation only. NEXT: Claude to start from Marched storms ON and coordinate shared FX with stimming-i85o.
