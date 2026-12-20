---
# stimming-h0i6
title: 'FX lab: the Camera card (Film shutter, lens, film and sensor in one)'
status: todo
type: feature
priority: normal
tags:
    - strand:fx
created_at: 2026-12-08T06:40:29Z
updated_at: 2026-12-19T11:46:26Z
parent: stimming-vmj5
---



Tom, 2026-12-07: "what other possible settings coudl we get here that three js can do -- we'll call this one film shutter"; then "Do it" (next week). Parts checked in three 0.186.1's examples/jsm/tsl/display.

Film shutter stays about time; lens and film stock get their own WebGPU card. Each part is a three.js TSL node, so several are three vs ours pairs (stimming-lbzd).


## 2026-12-08

Tom, 2026-12-08: "why not merge? can't we have a toggle between digital / analog -- optics are the same for either no??"; then "do it". Film shutter and the Lens and stock card become one Camera card. Looks (bleach bypass, sepia, LUTs) go to the Grade card.


## NEXT (2026-12-08, end of the Camera chat)

Tom looks at the Camera card (fxlab/?m=film) and its in-progress beans: scnk, 2fyh, wf1u, gm0v, qo8d, gvxd, mai9, aj3d, n0wg, ks3c, lql2, the shader parts (tcjx, oij1, hku5, mxyx, a5vc, ihkv, loyq). Close each on his yes. Then: aperture and focus (qbfa), white balance by medium (ellw), Video tube (stimming-xrnc). The adjudant handoff line is still to write: vault writes go through adjudant only.

## Tom's look, per part (2026-12-13)

- [ ] Tom looks: Film shutter: shutter speed readout (1/x s) (stimming-2fyh)
- [ ] Tom looks: Film shutter: rolling shutter (stimming-a5vc)
- [ ] Tom looks: Camera card: quick tips on all, film stocks and sensor types (stimming-aj3d)
- [ ] Tom looks: Film shutter: Step, one film frame while paused (stimming-gm0v)
- [ ] Tom looks: Film shutter: tooltips on every control (stimming-gvxd)
- [ ] Tom looks: Film shutter: expose with shutter (stimming-hku5)
- [ ] Tom looks: Film shutter: 3:2 pulldown judder (stimming-ihkv)
- [ ] Tom looks: Film shutter: object motion blur from the velocity buffer (MotionBlur) (stimming-ks3c)
- [ ] Tom looks: Film shutter: test scene, a spinning wheel and a passing car (stimming-loyq)
- [ ] Tom looks: Film shutter: a TRAA switch (temporal anti-aliasing) (stimming-lql2)
- [ ] Tom looks: Camera card: Analog / Digital, grain, noise, halation (stimming-mai9)
- [ ] Tom looks: Film shutter: long exposure (Bulb) light trails (stimming-mxyx)
- [ ] Tom looks: Film shutter: exposure flicker (stimming-oij1)
- [ ] Tom looks: Film shutter: sensible camera and scene controls (stimming-qo8d)
- [ ] Tom looks: Film shutter: shutter in degrees (90, 180, 270, 360) (stimming-scnk)
- [ ] Tom looks: Film shutter: gate weave (stimming-tcjx)
- [ ] Tom looks: Film shutter: frame rate presets (8, 12, 24, 25, 30, 60) (stimming-wf1u)

Tom, 2026-12-19: the FX lab strand resumes as docs/plans/fx-front.md, bean stimming-fyw3. One Film card: Camera, Film WebGL and Film finish. Stocks, weave, flicker, sensors, Bulb and Expose move into the shared Film module.
